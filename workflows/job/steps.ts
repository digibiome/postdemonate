import { prepareJob, runJobPhase, type JobPhase } from '@/system/scheduling/phases';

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
