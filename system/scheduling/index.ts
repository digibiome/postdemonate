import { getFutureMatches } from '@datasert/cronjs-matcher';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { selectDueMerchantTasks } from '@/system/scheduling/merchants';
import { selectDueTrusteeTasks } from '@/system/scheduling/trustees';

export type { ScheduledTask } from '@/system/scheduling/types';

export async function selectDueScheduledTasks(tx: TransactionClient, scheduledAt: Date) {
  const [merchantTasks, trusteeTasks] = await Promise.all([
    selectDueMerchantTasks(tx, scheduledAt),
    selectDueTrusteeTasks(tx, scheduledAt),
  ]);

  return [...merchantTasks, ...trusteeTasks];
}

export async function selectNextScheduledAt(tx: TransactionClient, from: Date, includeFrom = true) {
  const [merchants, bankAccounts] = await Promise.all([
    tx.merchant.findMany({
      select: {
        acknowledgementFrequency: true,
        remittanceAdviceFrequency: true,
        overdueRemittanceFrequency: true,
        remittanceSimulation: { select: { remittanceFrequency: true } },
      },
    }),
    tx.bankAccount.findMany({
      where: { trusteeships: { some: {} } },
      select: {
        reconciliationFrequency: true,
        settlementAdviceFrequency: true,
        overdueSettlementFrequency: true,
        settlementSimulation: { select: { settlementFrequency: true } },
      },
    }),
  ]);

  if (bankAccounts.length === 0) throw new Error('No trustee bank account found for scheduling');

  const expressions = merchants.flatMap((merchant) => [
    merchant.acknowledgementFrequency,
    merchant.remittanceAdviceFrequency,
    merchant.overdueRemittanceFrequency,
    ...(merchant.remittanceSimulation === null
      ? []
      : [merchant.remittanceSimulation.remittanceFrequency]),
  ]);
  for (const bankAccount of bankAccounts) {
    expressions.push(bankAccount.reconciliationFrequency);
    expressions.push(bankAccount.settlementAdviceFrequency);
    expressions.push(bankAccount.overdueSettlementFrequency);
    if (bankAccount.settlementSimulation !== null) {
      expressions.push(bankAccount.settlementSimulation.settlementFrequency);
    }
  }
  if (expressions.length === 0) throw new Error('No database schedules are configured');

  const utcMinute = new Date(Math.floor(from.getTime() / 60_000) * 60_000);
  const startAt = new Date(utcMinute.getTime() + (includeFrom ? 0 : 60_000));
  const matches = expressions.map((expression) => {
    const match = getFutureMatches(expression, {
      startAt: startAt.toISOString(),
      matchCount: 1,
    })[0];
    if (match === undefined) throw new Error(`Schedule has no future match: ${expression}`);
    return new Date(match);
  });

  return new Date(Math.min(...matches.map((match) => match.getTime())));
}
