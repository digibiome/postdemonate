import { donationScheduler as chain } from '@/system/scheduling/alarm/workflow';

/**
 * Temporary. The scheduler used to live here, and its path is part of its ID. A run that is asleep
 * during the deployment of the move starts the next one by this path. That one works as usual,
 * and the run after it uses the new path. Remove this folder once the live chain has moved.
 */
export async function donationScheduler(input: { scheduledAt: string }) {
  'use workflow';
  return await chain(input);
}
