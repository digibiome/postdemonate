import type { Database } from '@/libraries/prisma';

export async function reconcileMerchantAcknowledgementCount(
  client: Database,
  merchantId: number,
  storedCount: number,
) {
  const actualCount = await client.acknowledgement.count({
    where: { partnership: { merchantId } },
  });
  if (storedCount < actualCount)
    await client.merchant.update({
      where: { id: merchantId },
      data: { acknowledgementCount: actualCount },
    });
  return Math.max(storedCount, actualCount);
}
export async function reconcileMerchantRemittanceCount(
  client: Database,
  merchantId: number,
  storedCount: number,
) {
  const actualCount = await client.remittance.count({ where: { merchantId } });
  if (storedCount < actualCount)
    await client.merchant.update({
      where: { id: merchantId },
      data: { remittanceAdviceCount: actualCount },
    });
  return Math.max(storedCount, actualCount);
}
