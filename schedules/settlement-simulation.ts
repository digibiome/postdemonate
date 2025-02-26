import { prisma } from '../libraries/prisma';
import { Ledger, SettlementStatus } from '@prisma/client';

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
