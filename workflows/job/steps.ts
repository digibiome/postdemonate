import { notifyFollowers } from '@/services/notification/followers';
import type { JobPhase } from '@/system/scheduling/definition';
import { prepareJob, runJobPhase } from '@/system/scheduling/phases';
import { log } from '@/system/telemetry';

export async function prepareJobStep(jobId: string) {
  'use step';
  return await prepareJob(jobId);
}
prepareJobStep.maxRetries = 5;

export async function runJobPhaseStep(jobId: string, phase: JobPhase) {
  'use step';
  await runJobPhase(jobId, phase);
}
runJobPhaseStep.maxRetries = 5;

/** Runs after the job's writes. A notification problem never fails a financial job. */
export async function notifyFollowersStep() {
  'use step';
  try {
    await notifyFollowers();
  } catch (error) {
    log.error('Failed to notify followers', error);
  }
}
