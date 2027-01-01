import { sleep } from 'workflow';
import { start } from 'workflow/api';
import { HookConflictError } from 'workflow/errors';
import { processSchedulerMinuteStep } from '@/system/scheduling/alarm/steps';

const MAX_MINUTE_ATTEMPTS = 30;

type SchedulerInput = { scheduledAt: string };
type SchedulerResult = {
  scheduledAt: string;
  /** Missing when the jobs are switched off. */
  next?: string;
  continuedAs?: string;
  mergedInto?: string;
};

/**
 * One link in the scheduler chain. It sleeps until its logical minute without
 * using compute, processes that minute, then starts the run for the next due
 * minute and ends. Runs are keyed by minute, so duplicate or rescheduled
 * chains merge instead of running twice. When staff have the jobs switched off,
 * the run does nothing and the chain ends.
 */
export async function donationScheduler(input: SchedulerInput): Promise<SchedulerResult> {
  'use workflow';

  const { scheduledAt } = input;
  await sleep(new Date(scheduledAt));

  let minute: Awaited<ReturnType<typeof processSchedulerMinuteStep>> | undefined;
  for (let attempt = 1; minute === undefined; attempt += 1) {
    try {
      minute = await processSchedulerMinuteStep(scheduledAt);
    } catch (error) {
      // Keep the minute: the persisted position still points here, so the
      // watchdog or the next donation restarts the chain if this run gives up.
      if (attempt >= MAX_MINUTE_ATTEMPTS) throw error;
      await sleep('1m');
    }
  }

  if (minute.next === null) return { scheduledAt };
  const { next, token, deploymentId } = minute;
  try {
    const args = [{ scheduledAt: next }] as [SchedulerInput];
    const run: { runId: string } =
      deploymentId === undefined
        ? await start(donationScheduler, args, { hook: { token } })
        : await start(donationScheduler, args, { hook: { token }, deploymentId });
    return { scheduledAt, next, continuedAs: run.runId };
  } catch (error) {
    // Another chain already owns the next minute: this chain merges into it.
    if (!HookConflictError.is(error)) throw error;
    return { scheduledAt, next, mergedInto: error.conflictingRunId };
  }
}
