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
  const bankAccount = await tx.bankAccount.findFirst({
    where: { id: 1 },
    select: {
      id: true,
      tag: true,
      reconciliationFrequency: true,
      settlementAdviceFrequency: true,
      settlementSimulation: { select: { settlementFrequency: true } },
    },
  });
  if (bankAccount === null) throw new Error('No trustee bank account found for scheduling');
  const tasks: ScheduledTask[] = [];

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

  return tasks;
}
