import { prisma } from '@/libraries/prisma';

export async function reconcileMerchantAcknowledgementCount(
  merchantId: number,
  storedCount: number,
) {
  return await prisma.$transaction(async (tx) => {
    const actualCount = await tx.acknowledgement.count({
      where: { partnership: { merchantId } },
    });
    if (storedCount < actualCount)
      await tx.merchant.update({
        where: { id: merchantId },
        data: { acknowledgementCount: actualCount },
      });
    return Math.max(storedCount, actualCount);
  });
}
export async function reconcileMerchantRemittanceCount(merchantId: number, storedCount: number) {
  return await prisma.$transaction(async (tx) => {
    const actualCount = await prisma.remittance.count({
      where: { merchantId },
    });
    if (storedCount < actualCount)
      await prisma.merchant.update({
        where: { id: merchantId },
        data: { remittanceAdviceCount: actualCount },
      });
    return Math.max(storedCount, actualCount);
  });
}
