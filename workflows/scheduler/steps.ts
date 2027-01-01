import { schedulerRunToken } from '@/system/scheduling/alarm/position';
import { runDueJobs } from '@/system/scheduling/alarm/run-due-jobs';
import { readJobSwitch } from '@/system/scheduling/alarm/switch';
import { readSetting } from '@/system/settings';

/**
 * Does all the work of a minute in one step, because Vercel counts every step against a monthly
 * allowance. Trying it again is safe: finished jobs stay finished, and the others carry on.
 *
 * It does nothing when staff have the jobs switched off, and returns no next minute.
 *
 * On Vercel the next run starts on the latest deployment, so the long-lived chain picks up new
 * code instead of staying on the deployment it began on.
 */
export async function processSchedulerMinuteStep(scheduledAt: string) {
  'use step';
  if (!(await readJobSwitch()).on) return { next: null };
  const { logicalScheduledAt } = await runDueJobs(scheduledAt);
  return {
    next: logicalScheduledAt,
    token: schedulerRunToken(logicalScheduledAt),
    deploymentId: readSetting('VERCEL') ? ('latest' as const) : undefined,
  };
}
