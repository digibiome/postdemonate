import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';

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
