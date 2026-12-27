import { randomInt } from 'node:crypto';
import type { PrismaClient } from '@/database/resources/client';
import {
  AcknowledgementStatus,
  DonationSource,
  RemittanceStatus,
} from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { amountPicker, chooseCompanions, planMoments } from '@/domain/generation';
import { verifyPartnershipForDonationTaggingWithClient } from '@/domain/verification/partnership';
import { getPrisma } from '@/libraries/prisma';
import { aggregateDonationsByAcknowledgement, recordDonations } from '@/repositories/donation';
import { composeDonation } from '@/services/collection/compose';
import { getNextOccurrence } from '@/system/scheduling/cron';

export type GenerationTrigger = 'post-donation' | 'rotation' | 'remittance' | 'report-view';

type FillRequest = {
  tag: string;
  trigger: GenerationTrigger;
  now?: Date;
  client?: PrismaClient;
};

async function findPartnershipJourney(tx: TransactionClient, partnershipId: number) {
  return await tx.demoJourney.findFirst({
    where: { partnershipId },
    orderBy: { position: 'asc' },
  });
}

/** Draws how many donations a full period would generate. Null without a demo journey. */
export async function drawGenerationTargetCount(tx: TransactionClient, partnershipId: number) {
  const journey = await findPartnershipJourney(tx, partnershipId);
  if (journey === null) return null;
  return randomInt(journey.generationMinCount, journey.generationMaxCount + 1);
}

/**
 * The donations an acknowledgement should have received by `until`. The plan covers the whole
 * scheduled period, so a period that opened late or was ended early gets only its part of it.
 */
function planPeriod(
  acknowledgement: { tag: string; createdAt: Date; generationTargetCount: number },
  frequency: string,
  amounts: number[],
  until: Date,
) {
  const { tag, createdAt, generationTargetCount } = acknowledgement;
  // Not `closedBy`, which staff can move, and which would then change the plan.
  const end = getNextOccurrence(frequency, createdAt);
  const length = getNextOccurrence(frequency, end).getTime() - end.getTime();
  const start = new Date(end.getTime() - length);
  const pickAmount = amountPicker(tag, amounts);
  return planMoments(tag, start, end, generationTargetCount)
    .map((moment) => ({ createdAt: moment, amount: pickAmount() }))
    .filter((planned) => planned.createdAt >= createdAt && planned.createdAt <= until);
}

/** How many more periods, up to two, are scheduled to start before the remittance closes. */
function countPeriodsAfter(createdAt: Date, frequency: string, remittanceEnd: Date) {
  let count = 0;
  let start = getNextOccurrence(frequency, createdAt);
  while (count < 2 && start < remittanceEnd) {
    count += 1;
    start = getNextOccurrence(frequency, start);
  }
  return count;
}

/**
 * The periods of an acknowledgement's remittance that should look busy: every period with a
 * donor, and one or two around the first of those. Other periods stay empty, because filling
 * every hour of every merchant would add thousands of rows a day that no donor looks at.
 */
async function findBusyPeriods(client: PrismaClient, tag: string) {
  const acknowledgement = await client.acknowledgement.findUnique({
    where: { tag },
    select: {
      partnershipId: true,
      remittance: { select: { tag: true, status: true, createdAt: true } },
      partnership: {
        select: {
          merchant: {
            select: { acknowledgementFrequency: true, remittanceAdviceFrequency: true },
          },
        },
      },
    },
  });
  const remittance = acknowledgement?.remittance;
  if (!acknowledgement || remittance?.status !== RemittanceStatus.OPEN) return [];

  const periods = await client.acknowledgement.findMany({
    where: {
      partnershipId: acknowledgement.partnershipId,
      remittanceTag: remittance.tag,
      generationTargetCount: { not: null },
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      tag: true,
      createdAt: true,
      donations: { where: { source: DonationSource.LIVE }, select: { id: true }, take: 1 },
    },
  });
  const first = periods.findIndex(({ donations }) => donations.length > 0);
  if (first === -1) return [];
  const { acknowledgementFrequency, remittanceAdviceFrequency } =
    acknowledgement.partnership.merchant;
  // Scheduled ends again, so that ending a period early does not change the choice.
  const after = countPeriodsAfter(
    periods[first].createdAt,
    acknowledgementFrequency,
    getNextOccurrence(remittanceAdviceFrequency, remittance.createdAt),
  );
  const companions = chooseCompanions(periods[first].tag, first, after).map((o) => first + o);
  return periods
    .filter(({ donations }, index) => donations.length > 0 || companions.includes(index))
    .map((period) => period.tag);
}

/** Adds the donations that one acknowledgement should have by `now` and does not have yet. */
async function fillPeriod({ tag, trigger, now, client }: Required<FillRequest>) {
  return await client.$transaction(
    async (tx) => {
      // Keeps the remittance from closing until these donations are part of it. Once it has
      // closed its amount is fixed, and more donations would leave the books unbalanced.
      const { remittanceTag } = await tx.acknowledgement.findUniqueOrThrow({
        where: { tag },
        select: { remittanceTag: true },
      });
      const [remittance] = await tx.$queryRaw<{ status: RemittanceStatus }[]>`
        SELECT "status" FROM "Remittance" WHERE "tag" = ${remittanceTag} FOR SHARE`;
      if (remittance?.status !== RemittanceStatus.OPEN) return 0;

      // Serializes concurrent fills and closing. After the remittance, like every other lock on
      // both (see `holdOpenPeriod`).
      await tx.$queryRaw`SELECT 1 FROM "Acknowledgement" WHERE "tag" = ${tag} FOR NO KEY UPDATE`;
      const acknowledgement = await tx.acknowledgement.findUniqueOrThrow({
        where: { tag },
        include: {
          partnership: { select: { merchant: { select: { acknowledgementFrequency: true } } } },
          _count: { select: { donations: { where: { source: DonationSource.GENERATED } } } },
        },
      });
      const { partnershipId, createdAt, closedAt, closedBy, generationTargetCount } =
        acknowledgement;
      // Moved to another remittance in the meantime, which is not locked.
      if (acknowledgement.remittanceTag !== remittanceTag) return 0;
      if (generationTargetCount === null) return 0;
      const journey = await findPartnershipJourney(tx, partnershipId);
      if (journey === null) return 0;
      const { pointId, currency, amounts } = journey;

      // The plan is in order and never changes, so the donations already made are its start.
      const missing = planPeriod(
        { tag, createdAt, generationTargetCount },
        acknowledgement.partnership.merchant.acknowledgementFrequency,
        amounts,
        closedAt ?? (now < closedBy ? now : closedBy),
      ).slice(acknowledgement._count.donations);
      if (missing.length === 0) return 0;

      const partnership = await verifyPartnershipForDonationTaggingWithClient(
        tx,
        partnershipId,
        pointId,
      );
      const created = await recordDonations(
        tx,
        missing.map((planned) =>
          composeDonation(partnership, {
            ...planned,
            partnershipId,
            pointId,
            currency,
            acknowledgementTag: tag,
            source: DonationSource.GENERATED,
          }),
        ),
      );
      // Closing stores the totals, so a closed acknowledgement needs them refreshed.
      if (acknowledgement.status === AcknowledgementStatus.CLOSED) {
        await tx.acknowledgement.update({
          where: { tag },
          data: await aggregateDonationsByAcknowledgement(tx, acknowledgement.id),
        });
      }
      console.dir({ message: 'acknowledgement filled', tag, trigger, created });
      return created;
    },
    { maxWait: 10_000, timeout: 20_000 },
  );
}

/**
 * Generates the donations that the busy periods of an acknowledgement's remittance should
 * have received by `now`, so a donor sees their donation among others. Returns how many were
 * added. Safe to call repeatedly and concurrently.
 */
export async function ensureAcknowledgementVolume({
  tag,
  trigger,
  now = new Date(),
  client = getPrisma(),
}: FillRequest) {
  let created = 0;
  for (const period of await findBusyPeriods(client, tag)) {
    created += await fillPeriod({ tag: period, trigger, now, client });
  }
  return created;
}

/** `ensureAcknowledgementVolume` for callers that must carry on when it fails. */
export async function fillAcknowledgement(request: FillRequest) {
  try {
    await ensureAcknowledgementVolume(request);
  } catch (error) {
    console.error('Failed to fill acknowledgement', {
      tag: request.tag,
      trigger: request.trigger,
      error,
    });
  }
}
