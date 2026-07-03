import { isTimeMatches } from '@datasert/cronjs-matcher';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { createScheduledTask, type ScheduledTask } from '@/system/scheduling/types';

function isDue(expression: string, scheduledAt: Date) {
  return isTimeMatches(expression, scheduledAt.toISOString());
}

export async function selectDueMerchantTasks(
  tx: TransactionClient,
  scheduledAt: Date,
): Promise<ScheduledTask[]> {
  const merchants = await tx.merchant.findMany({
    select: {
      id: true,
      tag: true,
      acknowledgementFrequency: true,
      remittanceAdviceFrequency: true,
      overdueRemittanceFrequency: true,
      remittanceSimulation: {
        select: {
          remittanceFrequency: true,
        },
      },
      partnerships: {
        select: {
          id: true,
          campaign: { select: { tag: true } },
        },
      },
    },
  });
  const tasks: ScheduledTask[] = [];

  for (const merchant of merchants) {
    if (isDue(merchant.acknowledgementFrequency, scheduledAt)) {
      for (const partnership of merchant.partnerships) {
        tasks.push(
          createScheduledTask(
            { type: 'rotate-acknowledgement', partnershipId: partnership.id },
            scheduledAt,
            `ack-${merchant.tag}-${partnership.campaign.tag ?? partnership.id}`,
          ),
        );
      }
    }
    if (isDue(merchant.remittanceAdviceFrequency, scheduledAt)) {
      tasks.push(
        createScheduledTask(
          { type: 'issue-merchant-remittance', merchantId: merchant.id },
          scheduledAt,
          `remittance-${merchant.tag}`,
        ),
      );
    }
    if (
      merchant.remittanceSimulation !== null &&
      isDue(merchant.remittanceSimulation.remittanceFrequency, scheduledAt)
    ) {
      tasks.push(
        createScheduledTask(
          { type: 'simulate-merchant-remittance', merchantId: merchant.id },
          scheduledAt,
          `inbound-${merchant.tag}`,
        ),
      );
    }
    if (isDue(merchant.overdueRemittanceFrequency, scheduledAt)) {
      tasks.push(
        createScheduledTask(
          { type: 'collect-overdue-remittances', merchantId: merchant.id },
          scheduledAt,
          `collect-${merchant.tag}`,
        ),
      );
    }
  }

  return tasks;
}
