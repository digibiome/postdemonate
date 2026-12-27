import {
  AcknowledgementCloseReason,
  AcknowledgementStatus,
  RemittanceStatus,
} from '@/database/resources/enums';
import type { Database, Transaction } from '@/libraries/prisma';
import {
  aggregateDonationsByAcknowledgement,
  groupDonationsByAcknowledgements,
} from '@/repositories/donation';
import type { OpenAcknowledgementDTO } from '@/repositories/types';

export async function findOpenAcknowledgementsByPartnershipId(
  client: Database,
  partnershipId: number,
) {
  return await client.acknowledgement.findMany({
    where: { partnershipId, status: AcknowledgementStatus.OPEN },
    orderBy: { createdAt: 'desc' },
    include: { remittance: { select: { status: true } } },
  });
}
export async function openAcknowledgement(
  tx: Transaction,
  acknowledgement: OpenAcknowledgementDTO,
) {
  // A repeated job finds the acknowledgement that it opened before.
  await tx.acknowledgement.createMany({ data: acknowledgement, skipDuplicates: true });
  return await tx.acknowledgement.findUniqueOrThrow({ where: { tag: acknowledgement.tag } });
}
/**
 * Keeps a period open until the end of the transaction, so that a donation recorded in it is part
 * of the totals stored when it closes. Returns false if the period has already closed.
 *
 * Locks are taken in the order merchant, remittance, acknowledgement, so that they cannot deadlock.
 */
export async function holdOpenPeriod(
  tx: Transaction,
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
  tx: Transaction,
  id: number,
  closeReason: AcknowledgementCloseReason,
  closedAt: Date,
) {
  // Waits for donations that are being recorded, so that the totals include them.
  await tx.$queryRaw`SELECT 1 FROM "Acknowledgement" WHERE "id" = ${id} FOR NO KEY UPDATE`;
  const { amount, count } = await aggregateDonationsByAcknowledgement(tx, id);
  return await tx.acknowledgement.update({
    where: { id },
    data: { status: AcknowledgementStatus.CLOSED, closedAt, closeReason, amount, count },
  });
}
export async function closeAcknowledgementsByRemittanceTag(
  tx: Transaction,
  remittanceTag: string,
  closeReason: AcknowledgementCloseReason = AcknowledgementCloseReason.SCHEDULED_ROTATION,
  closedAt = new Date(),
) {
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
}
export async function closeAcknowledgements(
  tx: Transaction,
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
