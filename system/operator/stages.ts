import type { PrismaClient } from '@/database/resources/client';
import { AcknowledgementStatus, DonationStatus } from '@/database/resources/enums';
import { resolveMerchantTrusteeAccount } from '@/domain/verification/banking';
import { createManualJob, finishManualJob, ManualJobError } from '@/system/operator/manual';
import type { ScheduledTaskInput } from '@/system/scheduling/types';

export type StageKey =
  | 'donated'
  | 'acknowledged'
  | 'issued'
  | 'paid'
  | 'remitted'
  | 'scheduled'
  | 'settled'
  | 'released';

type Evidence = { label: string; href: string };
export type DonationStage = { key: StageKey; title: string; done: boolean; evidence: Evidence[] };

const REMITTED_STATUSES: DonationStatus[] = [
  DonationStatus.REMITTED,
  DonationStatus.SCHEDULED,
  DonationStatus.PENDING,
  DonationStatus.RELEASED,
];

/** Reads how far a donation has come from its records, whoever moved it. Null if unknown. */
export async function readDonationStages(client: PrismaClient, tag: string) {
  const donation = await client.donation.findUnique({
    where: { tag },
    include: {
      partnership: {
        include: { merchant: true, campaign: { include: { charity: true } } },
      },
      acknowledgement: {
        include: {
          remittance: {
            include: {
              creditReconciliations: { orderBy: { id: 'desc' }, take: 1 },
              remittanceSupplementaries: { orderBy: { id: 'desc' }, take: 1 },
            },
          },
        },
      },
      settlement: {
        include: { debitReconciliations: { orderBy: { id: 'desc' }, take: 1 } },
      },
    },
  });
  if (donation === null) return null;

  const { acknowledgement, settlement, partnership } = donation;
  const { remittance } = acknowledgement;
  const [credit, debit] = await Promise.all([
    client.credit.findUnique({ where: { simulationKey: acknowledgement.remittanceTag } }),
    settlement && client.debit.findUnique({ where: { simulationKey: settlement.tag } }),
  ]);
  const incoming = remittance?.creditReconciliations[0]?.reconciliationTag;
  const outgoing = settlement?.debitReconciliations[0]?.reconciliationTag;
  const reminder = remittance?.remittanceSupplementaries[0]?.tag;

  const report = (label: string, path: string, reportTag?: string | null): Evidence[] =>
    reportTag
      ? [
          {
            label,
            href: `${path}/${encodeURIComponent(reportTag)}?tag=${encodeURIComponent(tag)}`,
          },
        ]
      : [];
  const ledger = (movement: unknown): Evidence[] =>
    movement ? [{ label: 'Ledger', href: '/ledger' }] : [];

  const stages: DonationStage[] = [
    {
      key: 'donated',
      title: 'Donation made',
      done: true,
      evidence: [{ label: 'Tracking', href: `/donations/${encodeURIComponent(tag)}` }],
    },
    {
      key: 'acknowledged',
      title: 'Acknowledgement closed',
      done: acknowledgement.status === AcknowledgementStatus.CLOSED,
      evidence: report('ACK', '/ack', acknowledgement.tag),
    },
    {
      key: 'issued',
      title: 'Remittance advice issued',
      done: Boolean(remittance?.issuedAt),
      evidence: [
        ...(remittance?.issuedAt ? report('REM', '/rem', remittance.tag) : []),
        ...report('RMD', '/rmd', reminder),
      ],
    },
    {
      key: 'paid',
      title: 'Merchant pays the trustee',
      done: credit !== null,
      evidence: ledger(credit),
    },
    {
      key: 'remitted',
      title: 'Incoming payment reconciled',
      done: REMITTED_STATUSES.includes(donation.status),
      evidence: report('REC', '/rec', incoming),
    },
    {
      key: 'scheduled',
      title: 'Payment to the charity scheduled',
      done: settlement !== null,
      evidence: [
        ...report('ADV', '/adv', settlement?.tag),
        ...report('SCH', '/sch', settlement?.paymentScheduleTag),
      ],
    },
    {
      key: 'settled',
      title: 'Trustee pays the charity',
      done: Boolean(debit),
      evidence: ledger(debit),
    },
    {
      key: 'released',
      title: 'Outgoing payment reconciled, donation released',
      done: donation.status === DonationStatus.RELEASED,
      evidence: report('REC', '/rec', outgoing),
    },
  ];
  // A later stage proves the earlier ones, even where a record looks different.
  const reached = stages.findLastIndex(({ done }) => done);
  for (const stage of stages.slice(0, reached)) stage.done = true;

  return {
    tag,
    amount: donation.amount,
    currency: donation.currency,
    status: donation.status,
    merchant: { id: partnership.merchant.id, name: partnership.merchant.name },
    charity: partnership.campaign.charity.name,
    partnershipId: donation.partnershipId,
    reached,
    stages,
    next: stages[reached + 1] ?? null,
  };
}

export type DonationStages = NonNullable<Awaited<ReturnType<typeof readDonationStages>>>;

/** The stages that can send notifications: each one ends in a reconciliation. */
export function stageNotifies(key: StageKey) {
  return key === 'remitted' || key === 'released';
}

async function stageJob(
  client: PrismaClient,
  key: StageKey,
  { partnershipId, merchant }: DonationStages,
): Promise<ScheduledTaskInput> {
  const merchantId = merchant.id;
  const bankAccountId = () => resolveMerchantTrusteeAccount(client, merchantId);
  switch (key) {
    case 'donated':
      throw new Error('Making a donation is not a job');
    case 'acknowledged':
      return { type: 'rotate-acknowledgement', partnershipId };
    case 'issued':
      return { type: 'issue-merchant-remittance', merchantId };
    case 'paid':
      return { type: 'simulate-merchant-remittance', merchantId };
    case 'scheduled':
      return { type: 'issue-trustee-settlements', bankAccountId: await bankAccountId() };
    case 'settled':
      return { type: 'simulate-trustee-settlement', bankAccountId: await bankAccountId() };
    case 'remitted':
    case 'released':
      return { type: 'reconcile-trustee', bankAccountId: await bankAccountId() };
  }
}

/**
 * Moves a donation to its next stage by running that stage's job now. The job is the
 * scheduler's own, so everything else waiting for the same job moves along with it.
 */
export async function runNextStage(client: PrismaClient, tag: string) {
  const before = await readDonationStages(client, tag);
  if (before === null) throw new ManualJobError('There is no donation with that tag.');
  if (before.next === null) return { jobId: null, donation: before };

  const jobId = await createManualJob(client, await stageJob(client, before.next.key, before));
  await finishManualJob(client, jobId);
  const donation = await readDonationStages(client, tag);
  if (donation === null || donation.reached <= before.reached) {
    throw new ManualJobError(
      `${jobId} finished, but the donation did not reach “${before.next.title}”.`,
    );
  }
  return { jobId, donation };
}
