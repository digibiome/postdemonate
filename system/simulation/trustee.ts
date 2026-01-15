import { SettlementStatus } from '@/database/resources/enums';
import { prisma } from '@/libraries/prisma';

export async function simulateTrusteeOutboundSettlement() {
  const settlements = await prisma.settlement.findMany({
    where: {
      status: {
        in: [SettlementStatus.SCHEDULED, SettlementStatus.PENDING, SettlementStatus.INCOMPLETE],
      },
    },
  });
  if (settlements.length === 0) return;
  await prisma.debit.createMany({
    data: settlements.map((settlement) => ({
      bankAccountId: 1,
      amount: settlement.amount,
      detailOne: settlement.tag,
    })),
  });
}
