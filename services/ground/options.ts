import type { PrismaClient } from '@/database/resources/client';
import type { ScheduledTaskInput } from '@/system/scheduling/types';

type JobType = ScheduledTaskInput['type'];

export const JOB_TITLES: Record<JobType, string> = {
  'rotate-acknowledgement': 'Close the acknowledgement',
  'issue-merchant-remittance': 'Issue the remittance advice',
  'simulate-merchant-remittance': 'Simulate the merchant paying',
  'collect-overdue-remittances': 'Chase overdue remittances',
  'reconcile-trustee': 'Reconcile the trustee account',
  'issue-trustee-settlements': 'Schedule payments to charities',
  'simulate-trustee-settlement': 'Simulate the trustee paying',
  'settle-overdue-settlements': 'Flag overdue payments to charities',
};

/** Every job staff can start, with who it can run for. Values are `<job type>:<entity id>`. */
export async function listJobOptions(client: PrismaClient) {
  const [partnerships, merchants, accounts] = await Promise.all([
    client.partnership.findMany({
      orderBy: { id: 'asc' },
      select: {
        id: true,
        merchant: { select: { name: true } },
        campaign: { select: { name: true } },
      },
    }),
    client.merchant.findMany({
      where: { partnerships: { some: {} } },
      orderBy: { id: 'asc' },
      select: { id: true, name: true },
    }),
    client.bankAccount.findMany({
      where: { trusteeships: { some: {} } },
      orderBy: { id: 'asc' },
      select: { id: true, tag: true },
    }),
  ]);
  const partnershipTargets = partnerships.map(({ id, merchant, campaign }) => ({
    id,
    name: [merchant.name, campaign.name].filter(Boolean).join(', ') || `Partnership ${id}`,
  }));
  const merchantTargets = merchants.map(({ id, name }) => ({ id, name: name ?? `Merchant ${id}` }));
  const accountTargets = accounts.map(({ id, tag }) => ({ id, name: tag }));
  const targets: Record<JobType, { id: number; name: string }[]> = {
    'rotate-acknowledgement': partnershipTargets,
    'issue-merchant-remittance': merchantTargets,
    'simulate-merchant-remittance': merchantTargets,
    'collect-overdue-remittances': merchantTargets,
    'reconcile-trustee': accountTargets,
    'issue-trustee-settlements': accountTargets,
    'simulate-trustee-settlement': accountTargets,
    'settle-overdue-settlements': accountTargets,
  };
  return (Object.keys(targets) as JobType[]).map((type) => ({
    title: JOB_TITLES[type],
    options: targets[type].map(({ id, name }) => ({ value: `${type}:${id}`, name })),
  }));
}

/** The report a finished job produced, when it has a page of its own. */
export function jobResultHref(resultKey: string | null) {
  const path = { ACK: '/ack', REM: '/rem', REC: '/rec', PAY: '/sch' }[resultKey?.slice(0, 3) ?? ''];
  return path === undefined ? null : `${path}/${encodeURIComponent(resultKey!)}`;
}

/** Latest donations people made, to pick one without knowing its tag. */
export async function listRecentDonations(client: PrismaClient, take = 8) {
  return await client.donation.findMany({
    where: { source: 'LIVE' },
    orderBy: { id: 'desc' },
    take,
    select: {
      tag: true,
      amount: true,
      currency: true,
      status: true,
      createdAt: true,
      partnership: { select: { merchant: { select: { name: true } } } },
    },
  });
}
