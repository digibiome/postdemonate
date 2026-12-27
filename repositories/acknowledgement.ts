import {
  AcknowledgementCloseReason,
  AcknowledgementStatus,
  RemittanceStatus,
} from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { inTransaction, prisma } from '@/libraries/prisma';
import {
  aggregateDonationsByAcknowledgement,
  groupDonationsByAcknowledgements,
} from '@/repositories/donation';
import type { OpenAcknowledgementDTO } from '@/repositories/types';

export async function findOpenAcknowledgementsByPartnershipId(
  tx: TransactionClient,
  partnershipId: number,
) {
  return await tx.acknowledgement.findMany({
    where: { partnershipId, status: AcknowledgementStatus.OPEN },
    orderBy: { createdAt: 'desc' },
    include: { remittance: { select: { status: true } } },
  });
}
export async function openAcknowledgement(
  tx: TransactionClient,
  acknowledgement: OpenAcknowledgementDTO,
) {
  // Not an upsert, which fails when a donation and a job open the same acknowledgement at once.
  await tx.acknowledgement.createMany({ data: acknowledgement, skipDuplicates: true });
  return await tx.acknowledgement.findUniqueOrThrow({ where: { tag: acknowledgement.tag } });
}
/**
 * Keeps a period open until the end of the transaction, so that a donation recorded in it is part
 * of the totals stored when it closes. Returns false if the period has already closed.
 *
 * Everything that locks both rows takes the remittance first, so that they cannot deadlock.
 */
export async function holdOpenPeriod(
  tx: TransactionClient,
  { tag, remittanceTag }: { tag: string; remittanceTag: string },
) {
  const [remittance] = await tx.$queryRaw<{ status: RemittanceStatus }[]>`
    SELECT "status" FROM "Remittance" WHERE "tag" = ${remittanceTag} FOR SHARE`;
  if (remittance?.status !== RemittanceStatus.OPEN) return false;
  const [acknowledgement] = await tx.$queryRaw<
    { status: AcknowledgementStatus; remittanceTag: string }[]
  >`
    SELECT "status", "remittanceTag" FROM "Acknowledgement" WHERE "tag" = ${tag} FOR SHARE`;
  return (
    acknowledgement?.status === AcknowledgementStatus.OPEN &&
    acknowledgement.remittanceTag === remittanceTag
  );
}
export async function closeAcknowledgement(
  client: TransactionClient,
  id: number,
  closeReason: AcknowledgementCloseReason = AcknowledgementCloseReason.SCHEDULED_ROTATION,
  closedAt = new Date(),
) {
  return await inTransaction(client, async (tx) => {
    // Waits for donations that are being recorded, so that the totals include them.
    await tx.$queryRaw`SELECT 1 FROM "Acknowledgement" WHERE "id" = ${id} FOR NO KEY UPDATE`;
    const { amount, count } = await aggregateDonationsByAcknowledgement(tx, id);
    return await tx.acknowledgement.update({
      where: { id },
      data: {
        status: AcknowledgementStatus.CLOSED,
        closedAt,
        closeReason,
        amount,
        count,
      },
    });
  });
}
export async function closeAcknowledgementsByRemittanceTag(
  client: TransactionClient,
  remittanceTag: string,
  closeReason: AcknowledgementCloseReason = AcknowledgementCloseReason.SCHEDULED_ROTATION,
  closedAt = new Date(),
) {
  await inTransaction(client, async (tx) => {
    const acknowledgements = await tx.acknowledgement.findMany({
      where: { remittanceTag },
      select: { id: true },
    });
    await closeAcknowledgements(
      tx,
      acknowledgements.map(({ id }) => id),
      closeReason,
      closedAt,
    );
  });
}
export async function closeSupersededAcknowledgements(
  client: TransactionClient,
  ids: number[],
  closeReason: AcknowledgementCloseReason = AcknowledgementCloseReason.SUPERSEDED,
  closedAt = new Date(),
) {
  await inTransaction(client, (tx) => closeAcknowledgements(tx, ids, closeReason, closedAt));
}
async function closeAcknowledgements(
  tx: TransactionClient,
  ids: number[],
  closeReason: AcknowledgementCloseReason,
  closedAt: Date,
) {
  // Waits for donations that are being recorded, so that the totals include them.
  await tx.$queryRaw`
    SELECT 1 FROM "Acknowledgement" WHERE "id" = ANY(${ids}) ORDER BY "id" FOR NO KEY UPDATE`;
  const acknowledgementTotals = await groupDonationsByAcknowledgements(tx, ids);
  for (const { acknowledgementTag, _sum, _count } of acknowledgementTotals) {
    await tx.acknowledgement.update({
      where: { tag: acknowledgementTag },
      data: {
        closedAt,
        status: AcknowledgementStatus.CLOSED,
        amount: _sum.amount || 0,
        count: _count,
        closeReason,
      },
    });
  }
  // The ones without donations have no totals. Left open, they would take in later donations,
  // which the remittance no longer counts.
  await tx.acknowledgement.updateMany({
    where: { id: { in: ids }, status: AcknowledgementStatus.OPEN },
    data: { closedAt, status: AcknowledgementStatus.CLOSED, closeReason, amount: 0, count: 0 },
  });
}
export async function getAllPartnershipsToSchedule() {
  // assume all partnerships are active
  return await prisma.partnership.findMany({
    select: {
      id: true,
      service: {
        select: {
          tag: true,
          tagVersion: true,
        },
      },
      campaign: {
        select: {
          tag: true,
          charity: {
            select: {
              tag: true,
            },
          },
        },
      },
      merchant: {
        select: {
          id: true,
          tag: true,
          acknowledgementFrequency: true,
          remittanceAdviceFrequency: true,
          remittanceDue: true,
          remittanceSimulation: {
            select: {
              remittanceFrequency: true,
            },
          },
        },
      },
    },
  });
}
