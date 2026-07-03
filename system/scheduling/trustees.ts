import { isTimeMatches } from '@datasert/cronjs-matcher';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { createScheduledTask, type ScheduledTask } from '@/system/scheduling/types';

function isDue(expression: string, scheduledAt: Date) {
  return isTimeMatches(expression, scheduledAt.toISOString());
}

export async function selectDueTrusteeTasks(
  tx: TransactionClient,
  scheduledAt: Date,
): Promise<ScheduledTask[]> {
  const bankAccounts = await tx.bankAccount.findMany({
    where: { trusteeships: { some: {} } },
    orderBy: { id: 'asc' },
    select: {
      id: true,
      tag: true,
      reconciliationFrequency: true,
      settlementAdviceFrequency: true,
      overdueSettlementFrequency: true,
      settlementSimulation: { select: { settlementFrequency: true } },
    },
  });
  if (bankAccounts.length === 0) throw new Error('No trustee bank account found for scheduling');
  const tasks: ScheduledTask[] = [];

  for (const bankAccount of bankAccounts) {
    if (isDue(bankAccount.reconciliationFrequency, scheduledAt)) {
      tasks.push(
        createScheduledTask(
          { type: 'reconcile-trustee', bankAccountId: bankAccount.id },
          scheduledAt,
          `reconciliation-${bankAccount.tag}`,
        ),
      );
    }
    if (isDue(bankAccount.settlementAdviceFrequency, scheduledAt)) {
      tasks.push(
        createScheduledTask(
          { type: 'issue-trustee-settlements', bankAccountId: bankAccount.id },
          scheduledAt,
          `settlement-${bankAccount.tag}`,
        ),
      );
    }
    if (
      bankAccount.settlementSimulation !== null &&
      isDue(bankAccount.settlementSimulation.settlementFrequency, scheduledAt)
    ) {
      tasks.push(
        createScheduledTask(
          { type: 'simulate-trustee-settlement', bankAccountId: bankAccount.id },
          scheduledAt,
          `outbound-${bankAccount.tag}`,
        ),
      );
    }
    if (isDue(bankAccount.overdueSettlementFrequency, scheduledAt)) {
      tasks.push(
        createScheduledTask(
          { type: 'settle-overdue-settlements', bankAccountId: bankAccount.id },
          scheduledAt,
          `settler-${bankAccount.tag}`,
        ),
      );
    }
  }

  return tasks;
}
