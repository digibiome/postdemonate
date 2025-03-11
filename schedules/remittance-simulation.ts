import { prisma, scheduler } from '@/libraries/globals';
import { Ledger, RemittanceStatus } from '@prisma/client';

export function remittanceSimulation(merchantId: number, remittanceFrequency: string) {
  scheduler.add(`rem-${merchantId}`, remittanceFrequency, async () => {
    const remittanceGroups = await prisma.remittance.groupBy({
      by: ['id'],
      _sum: {
        amount: true,
      },
      where: {
        merchantId: merchantId,
        status: RemittanceStatus.NOTIFIED,
      },
    });
    for (const remittanceGroup of remittanceGroups) {
      if (!remittanceGroup._sum.amount) {
        continue;
      }
      await prisma.bankRecord.create({
        data: {
          bankAccountId: 1,
          ledger: Ledger.CREDIT,
          amount: remittanceGroup._sum.amount,
          detailOne: `${remittanceGroup.id}`,
        },
      });
    }
  });
}
