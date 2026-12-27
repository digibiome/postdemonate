import type { Database } from '@/libraries/prisma';

export type TrusteeSettlementSimulationItem = {
  simulationKey: string;
  sourceTag: string;
  amount: number;
  bankAccountId: number;
};

export async function recordTrusteeOutboundSettlements(
  client: Database,
  items: TrusteeSettlementSimulationItem[],
) {
  for (const item of items) {
    await client.debit.upsert({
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
