import type { Database } from '@/libraries/prisma';

export type MerchantRemittanceSimulationItem = {
  simulationKey: string;
  sourceTag: string;
  amount: number;
  bankAccountId: number;
};

export async function recordMerchantInboundRemittances(
  client: Database,
  items: MerchantRemittanceSimulationItem[],
) {
  for (const item of items) {
    await client.credit.upsert({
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
