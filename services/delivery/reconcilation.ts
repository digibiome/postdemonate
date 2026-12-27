import type { Database } from '@/libraries/prisma';
export async function reconcileCharitySettlementCount(
  client: Database,
  charityId: number,
  storedCount: number,
) {
  const actualCount = await client.settlement.count({ where: { charityId } });
  if (storedCount < actualCount)
    await client.charity.update({
      where: { id: charityId },
      data: { settlementAdviceCount: actualCount },
    });
  return Math.max(storedCount, actualCount);
}
