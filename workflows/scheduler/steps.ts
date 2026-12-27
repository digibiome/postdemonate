import { processSchedulerMinute, schedulerRunToken } from '@/system/scheduling/scheduler';
import { readSetting } from '@/system/settings';

export async function processSchedulerMinuteStep(scheduledAt: string) {
  'use step';
  return await processSchedulerMinute(scheduledAt);
}

/**
 * On Vercel the next run starts on the latest deployment, so the long-lived
 * chain picks up new code instead of staying on the deployment it began on.
 */
export async function schedulerRunOptionsStep(logicalScheduledAt: string) {
  'use step';
  return {
    token: schedulerRunToken(logicalScheduledAt),
    deploymentId: readSetting('VERCEL') ? ('latest' as const) : undefined,
  };
}
