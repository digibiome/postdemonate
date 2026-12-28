type SchedulerInput = { scheduledAt: string };
type SchedulerResult = { scheduledAt: string; stopped: true };

/**
 * Ends the scheduler chain of an old preview. The chain starts each run on the
 * latest deployment of its branch, so deploying this over it makes its next
 * run stop at once. The stored position stays as it is.
 *
 * Only for that preview: never merge or release this.
 */
export async function donationScheduler(input: SchedulerInput): Promise<SchedulerResult> {
  'use workflow';

  return { scheduledAt: input.scheduledAt, stopped: true };
}
