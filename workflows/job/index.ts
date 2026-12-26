import { notifyFollowersStep, prepareJobStep, runJobPhaseStep } from './steps';

/**
 * Runs one persisted scheduled job. Each phase is a durable step whose writes
 * are idempotent and verified against the job's immutable plan.
 */
export async function donationJob(jobId: string) {
  'use workflow';

  const { phases } = await prepareJobStep(jobId);
  for (const phase of phases) {
    await runJobPhaseStep(jobId, phase);
  }
  await notifyFollowersStep();
  return { jobId, status: 'COMPLETED' as const };
}
