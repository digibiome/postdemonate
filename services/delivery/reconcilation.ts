import { TransactionClient } from '@/database/resources/internal/prismaNamespace';
export async function reconcileCharitySettlementCount(
  tx: TransactionClient,
  charityId: number,
  storedCount: number,
) {
  const actualCount = await tx.settlement.count({ where: { charityId } });
  if (storedCount < actualCount)
    await tx.charity.update({
      where: { id: charityId },
      data: { settlementAdviceCount: actualCount },
    });
  return Math.max(storedCount, actualCount);
}
