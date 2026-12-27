import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';

export type TrusteeSettlementSimulationItem = {
  simulationKey: string;
  sourceTag: string;
  amount: number;
  bankAccountId: number;
};

export async function recordTrusteeOutboundSettlements(
  tx: TransactionClient,
  items: TrusteeSettlementSimulationItem[],
) {
  for (const item of items) {
    await tx.debit.upsert({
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
