import { SettlementStatus } from '@/database/resources/enums';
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

export async function simulateTrusteeOutboundSettlement(
  tx: TransactionClient,
  bankAccountId: number,
) {
  const settlements = await tx.settlement.findMany({
    where: {
      trusteeAccountId: bankAccountId,
      status: {
        in: [SettlementStatus.SCHEDULED, SettlementStatus.PENDING, SettlementStatus.INCOMPLETE],
      },
    },
  });
  await recordTrusteeOutboundSettlements(
    tx,
    settlements.map(({ tag, amount }) => ({
      simulationKey: tag,
      sourceTag: tag,
      amount,
      bankAccountId,
    })),
  );
}
