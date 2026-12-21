import { getRun, start } from 'workflow/api';
import {
  ensureScheduler,
  inspectScheduler,
  scheduledJobRunToken,
} from '@/system/scheduling/scheduler';
import type { OperatorBindings } from '@/system/operator/types';
import { donationJob } from '@/workflows/job';

export async function operatorWorkflowCreate(_env: OperatorBindings, jobId: string) {
  const run = await start(donationJob, [jobId], { hook: { token: scheduledJobRunToken(jobId) } });
  return { id: jobId, runId: run.runId };
}

export async function operatorWorkflowStatus(_env: OperatorBindings, runId: string) {
  const run = getRun(runId);
  const status = await run.status;
  return {
    status,
    output: status === 'completed' ? await run.returnValue : undefined,
  };
}

export async function operatorSchedulerEnsure(env: OperatorBindings, referenceTime: number) {
  return await ensureScheduler(referenceTime, env.client);
}

export async function operatorSchedulerInspect(env: OperatorBindings) {
  return await inspectScheduler(env.client);
}
