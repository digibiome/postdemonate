import { RemittanceStatus } from '@/database/resources/enums';
import { prisma } from '@/libraries/prisma';

export async function simulateMerchantInboundRemittance(merchantId: number) {
  const remittances = await prisma.remittance.findMany({
    where: {
      merchantId,
      status: {
        in: [RemittanceStatus.ISSUED, RemittanceStatus.DELAYED, RemittanceStatus.INCOMPLETE],
      },
    },
  });
  if (remittances.length === 0) return;
  await prisma.credit.createMany({
    data: remittances.map((remittance) => ({
      bankAccountId: 1,
      amount: remittance.amount,
      detailOne: remittance.tag,
    })),
  });
}
