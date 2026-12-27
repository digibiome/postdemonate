import { RemittanceStatus } from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { resolveMerchantTrusteeAccount } from '@/domain/verification/banking';

export type MerchantRemittanceSimulationItem = {
  simulationKey: string;
  sourceTag: string;
  amount: number;
  bankAccountId: number;
};

export async function recordMerchantInboundRemittances(
  tx: TransactionClient,
  items: MerchantRemittanceSimulationItem[],
) {
  for (const item of items) {
    await tx.credit.upsert({
      where: { simulationKey: item.simulationKey },
      create: {
        bankAccountId: item.bankAccountId,
        amount: item.amount,
        detailOne: item.sourceTag,
        simulationKey: item.simulationKey,
      },
      update: {},
    });
  }
}

export async function simulateMerchantInboundRemittance(tx: TransactionClient, merchantId: number) {
  const bankAccountId = await resolveMerchantTrusteeAccount(tx, merchantId);
  const remittances = await tx.remittance.findMany({
    where: {
      merchantId,
      amount: { gt: 0 },
      status: {
        in: [RemittanceStatus.ISSUED, RemittanceStatus.DELAYED, RemittanceStatus.INCOMPLETE],
      },
    },
  });
  await recordMerchantInboundRemittances(
    tx,
    remittances.map(({ tag, amount }) => ({
      simulationKey: tag,
      sourceTag: tag,
      amount,
      bankAccountId,
    })),
  );
}
