import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';

export async function reconcileMerchantAcknowledgementCount(
  tx: TransactionClient,
  merchantId: number,
  storedCount: number,
) {
  const actualCount = await tx.acknowledgement.count({
    where: { partnership: { merchantId } },
  });
  if (storedCount < actualCount)
    await tx.merchant.update({
      where: { id: merchantId },
      data: { acknowledgementCount: actualCount },
    });
  return Math.max(storedCount, actualCount);
}
export async function reconcileMerchantRemittanceCount(
  tx: TransactionClient,
  merchantId: number,
  storedCount: number,
) {
  const actualCount = await tx.remittance.count({ where: { merchantId } });
  if (storedCount < actualCount)
    await tx.merchant.update({
      where: { id: merchantId },
      data: { remittanceAdviceCount: actualCount },
    });
  return Math.max(storedCount, actualCount);
}
