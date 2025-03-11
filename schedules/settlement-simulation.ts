import { prisma, scheduler } from '@/libraries/globals';
import { Ledger, SettlementStatus } from '@prisma/client';

export function settlementSimulation(settlementFrequency: string) {
  scheduler.add(`stl`, settlementFrequency, async () => {
    const settlementSchedules = await prisma.settlementSchedule.findMany({
      where: {
        status: SettlementStatus.NOTIFIED,
      },
    });

    await prisma.bankRecord.createMany({
      data: settlementSchedules.flatMap((settlementSchedule) => {
        return {
          bankAccountId: 1,
          ledger: Ledger.DEBIT,
          amount: settlementSchedule.amount,
          detailOne: `${settlementSchedule.id}`,
        };
      }),
    });
  });
}
