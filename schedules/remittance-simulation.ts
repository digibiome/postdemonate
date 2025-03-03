import { prisma } from '../libraries/prisma';
import { argument } from '../libraries/utilities';
import { Ledger, RemittanceStatus } from '@prisma/client';

const merchantId = Number(argument('--merchant-id'));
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
