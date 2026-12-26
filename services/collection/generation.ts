import { randomInt } from 'node:crypto';
import type { PrismaClient } from '@/database/resources/client';
import {
  AcknowledgementStatus,
  DonationSource,
  RemittanceStatus,
} from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { verifyPartnershipForDonationTaggingWithClient } from '@/domain/verification/partnership';
import { getPrisma } from '@/libraries/prisma';
import { aggregateDonationsByAcknowledgement, recordDonations } from '@/repositories/donation';
import { composeDonation } from '@/services/collection/compose';

export type GenerationTrigger = 'post-donation' | 'rotation' | 'report-view';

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

/** Draws how many donations a new acknowledgement should reach. Null without a demo journey. */
export async function drawGenerationTargetCount(tx: TransactionClient, partnershipId: number) {
  const journey = await findPartnershipJourney(tx, partnershipId);
  if (journey === null) return null;
  return randomInt(journey.generationMinCount, journey.generationMaxCount + 1);
}

/** Picks distinct millisecond timestamps in `[from, to]`, in order. */
function pickTimestamps(from: Date, to: Date, count: number) {
  const span = to.getTime() - from.getTime() + 1;
  if (span <= 0) return [];
  const offsets = new Set<number>();
  while (offsets.size < Math.min(count, span)) offsets.add(randomInt(span));
  return [...offsets].sort((a, b) => a - b).map((offset) => new Date(from.getTime() + offset));
}

/**
 * Tops an acknowledgement up to its stored target with generated donations, so a donor
 * sees their donation among others. Safe to call repeatedly and concurrently.
 *
 * Does nothing when:
 * - nobody has donated in the period. Periods rotate hourly for every merchant, so filling
 *   the ones that no donor will look at would add thousands of rows a day for nothing.
 * - the remittance is no longer open. Its amount is fixed then, and further donations
 *   would leave the books unbalanced.
 */
export async function ensureAcknowledgementVolume({
  tag,
  trigger,
  now = new Date(),
  client = getPrisma(),
}: FillRequest) {
  return await client.$transaction(
    async (tx) => {
      // Serializes concurrent fills and closing, but not the insertion of live donations.
      await tx.$queryRaw`SELECT 1 FROM "Acknowledgement" WHERE "tag" = ${tag} FOR NO KEY UPDATE`;
      const acknowledgement = await tx.acknowledgement.findUnique({
        where: { tag },
        include: { _count: { select: { donations: true } } },
      });
      if (acknowledgement === null || acknowledgement.generationTargetCount === null) return 0;
      const missing = acknowledgement.generationTargetCount - acknowledgement._count.donations;
      if (missing <= 0) return 0;

      // Keeps the remittance from closing until these donations are part of it.
      const [remittance] = await tx.$queryRaw<{ status: RemittanceStatus }[]>`
        SELECT "status" FROM "Remittance"
        WHERE "tag" = ${acknowledgement.remittanceTag} FOR SHARE`;
      if (remittance?.status !== RemittanceStatus.OPEN) return 0;

      const live = await tx.donation.findFirst({
        where: { acknowledgementTag: tag, source: DonationSource.LIVE },
        select: { id: true },
      });
      if (live === null) return 0;

      const { partnershipId, createdAt, closedAt, closedBy } = acknowledgement;
      const journey = await findPartnershipJourney(tx, partnershipId);
      if (journey === null) return 0;
      const { pointId, currency, amounts } = journey;
      const partnership = await verifyPartnershipForDonationTaggingWithClient(
        tx,
        partnershipId,
        pointId,
      );
      const until = closedAt ?? (now < closedBy ? now : closedBy);
      const created = await recordDonations(
        tx,
        pickTimestamps(createdAt, until, missing).map((timestamp) =>
          composeDonation(partnership, {
            partnershipId,
            pointId,
            currency,
            amount: amounts[randomInt(amounts.length)],
            createdAt: timestamp,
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
