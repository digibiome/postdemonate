import {
  RemittanceCloseReason,
  RemittanceStatus,
  RemittanceSupersessionReason,
} from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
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
  const { merchant, ...remittance } = await tx.remittance.create({
    data: { status: RemittanceStatus.OPEN, ...openRemittanceDTO },
    include: { merchant: true },
  });
  await tx.merchant.update({
    where: { id: merchant.id },
    data: { remittanceAdviceCount: merchant.remittanceAdviceCount + 1 },
  });
  return remittance;
}
export async function closeRemittance(
  tx: TransactionClient,
  tag: string,
  closeReason: RemittanceCloseReason = RemittanceCloseReason.SCHEDULED_ROTATION,
) {
  await closeAcknowledgementsByRemittanceTag(tx, tag, acknowledgementCloseReason.get(closeReason));
  const { amount, count } = await aggregateDonationsByRemittance(tx, tag);
  return await tx.remittance.update({
    where: { tag },
    data: {
      amount,
      balance: amount,
      count,
      status: RemittanceStatus.CLOSED,
      closedAt: new Date(),
      closeReason,
    },
  });
}
export async function supersedeRemittances(tx: TransactionClient, tags: string[], to: string) {
  await tx.remittance.updateMany({
    where: { tag: { in: tags } },
    data: {
      status: RemittanceStatus.SUPERSEDED,
      closedAt: new Date(),
      closeReason: RemittanceCloseReason.SUPERSEDED,
    },
  });
  await tx.remittanceSupersession.createMany({
    data: tags.map((tag) => ({
      fromRemittanceTag: tag,
      toRemittanceTag: to,
      reason: RemittanceSupersessionReason.SYSTEM_RECOVERY,
    })),
  });
}
export async function findClosedRemittancesByMerchantId(tx: TransactionClient, merchantId: number) {
  return await tx.remittance.findMany({
    where: { merchantId, status: RemittanceStatus.CLOSED },
    orderBy: { createdAt: 'desc' },
  });
}
export async function issueRemittance(tx: TransactionClient, tag: string) {
  return await tx.remittance.update({
    where: { tag },
    data: { issuedAt: new Date(), status: RemittanceStatus.ISSUED },
  });
}
