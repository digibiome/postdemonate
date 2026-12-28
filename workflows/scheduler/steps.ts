import { processSchedulerMinute, schedulerRunToken } from '@/system/scheduling/minute';
import { isPreview, readSetting } from '@/system/settings';

/**
 * Does all the work of a minute in one step, because Vercel counts every step against a monthly
 * allowance. Trying it again is safe: finished jobs stay finished, and the others carry on.
 *
 * On Vercel the next run starts on the latest deployment, so the long-lived chain picks up new
 * code instead of staying on the deployment it began on.
 */
export async function processSchedulerMinuteStep(scheduledAt: string) {
  'use step';
  const { logicalScheduledAt } = await processSchedulerMinute(scheduledAt);
  return {
    next: logicalScheduledAt,
    continues: !isPreview(),
    token: schedulerRunToken(logicalScheduledAt),
    deploymentId: readSetting('VERCEL') ? ('latest' as const) : undefined,
  };
}
