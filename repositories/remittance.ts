import {
  RemittanceCloseReason,
  RemittanceStatus,
  RemittanceSupersessionReason,
} from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { inTransaction } from '@/libraries/prisma';
import { closeAcknowledgementsByRemittanceTag } from '@/repositories/acknowledgement';
import { aggregateDonationsByRemittance } from '@/repositories/donation';
import { acknowledgementCloseReason, type OpenRemittanceDTO } from '@/repositories/types';

export async function findOpenRemittancesByMerchantId(tx: TransactionClient, merchantId: number) {
  return await tx.remittance.findMany({
    where: { merchantId, status: RemittanceStatus.OPEN },
    orderBy: { createdAt: 'desc' },
  });
}
export async function openRemittance(tx: TransactionClient, openRemittanceDTO: OpenRemittanceDTO) {
  // Not an upsert, which fails when a donation and a job open the same remittance at once.
  await tx.remittance.createMany({
    data: { status: RemittanceStatus.OPEN, ...openRemittanceDTO },
    skipDuplicates: true,
  });
  const remittance = await tx.remittance.findUniqueOrThrow({
    where: { tag: openRemittanceDTO.tag },
  });
  const remittanceAdviceCount = await tx.remittance.count({
    where: { merchantId: openRemittanceDTO.merchantId },
  });
  await tx.merchant.update({
    where: { id: openRemittanceDTO.merchantId },
    data: { remittanceAdviceCount },
  });
  return remittance;
}
/**
 * Closes a remittance that is still open. One that has moved on keeps its state, so a late or
 * repeated call cannot reopen the way to issuing it again.
 */
export async function closeRemittance(
  client: TransactionClient,
  tag: string,
  closeReason: RemittanceCloseReason = RemittanceCloseReason.SCHEDULED_ROTATION,
  closedAt = new Date(),
) {
  return await inTransaction(client, async (tx) => {
    await lockRemittances(tx, [tag]);
    await closeAcknowledgementsByRemittanceTag(
      tx,
      tag,
      acknowledgementCloseReason.get(closeReason),
      closedAt,
    );
    const { amount, count } = await aggregateDonationsByRemittance(tx, tag);
    await tx.remittance.updateMany({
      where: { tag, status: RemittanceStatus.OPEN },
      data: {
        amount,
        balance: amount,
        count,
        status: RemittanceStatus.CLOSED,
        closedAt,
        closeReason,
      },
    });
    return await tx.remittance.findUniqueOrThrow({ where: { tag } });
  });
}
/**
 * Waits for donations that are being recorded, and keeps new ones out until the transaction ends.
 * See `holdOpenPeriod`.
 */
export async function lockRemittances(tx: TransactionClient, tags: string[]) {
  await tx.$queryRaw`
    SELECT 1 FROM "Remittance" WHERE "tag" = ANY(${tags})
    ORDER BY "tag" FOR NO KEY UPDATE`;
}
/**
 * Replaces remittances with another one, which takes over their acknowledgements. Payment
 * matching, reminders and settlement all find donations through the acknowledgement's
 * remittance, so donations left on a superseded remittance would never move again.
 */
export async function supersedeRemittances(
  tx: TransactionClient,
  tags: string[],
  to: string,
  closedAt = new Date(),
) {
  for (const tag of tags) {
    await tx.remittanceSupersession.upsert({
      where: { fromRemittanceTag: tag },
      create: {
        fromRemittanceTag: tag,
        toRemittanceTag: to,
        reason: RemittanceSupersessionReason.SYSTEM_RECOVERY,
      },
      update: {},
    });
  }
  await tx.acknowledgement.updateMany({
    where: { remittanceTag: { in: tags } },
    data: { remittanceTag: to },
  });
  await tx.remittance.updateMany({
    where: { tag: { in: tags } },
    data: {
      status: RemittanceStatus.SUPERSEDED,
      closedAt,
      closeReason: RemittanceCloseReason.SUPERSEDED,
    },
  });
}
/**
 * Closed remittances that still have to be issued. One without donations has nothing to pay,
 * so it stays closed and is never issued.
 */
export const REMITTANCE_TO_ISSUE = { status: RemittanceStatus.CLOSED, amount: { gt: 0 } };

/** The remittances to bill once the periods that end by `endedBy` have closed. */
export async function findRemittancesToBill(
  tx: TransactionClient,
  merchantId: number,
  endedBy: Date,
) {
  return await tx.remittance.findMany({
    where: {
      merchantId,
      OR: [REMITTANCE_TO_ISSUE, { status: RemittanceStatus.OPEN, closedBy: { lte: endedBy } }],
    },
    orderBy: [{ createdAt: 'asc' }, { tag: 'asc' }],
    select: { tag: true },
  });
}
export async function issueRemittance(tx: TransactionClient, tag: string, issuedAt = new Date()) {
  return await tx.remittance.update({
    where: { tag },
    data: { issuedAt, status: RemittanceStatus.ISSUED },
  });
}
