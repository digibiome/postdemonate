import { getDonationScheduler } from '@/system/scheduling/scheduler';
import type { OperatorBindings } from '@/system/operator/types';

export async function operatorWorkflowCreate(env: OperatorBindings, jobId: string) {
  const instance = await env.DONATION_JOB_WORKFLOW.create({
    id: jobId,
    params: { jobId },
  });
  return { id: instance.id };
}

export async function operatorWorkflowStatus(env: OperatorBindings, jobId: string) {
  const instance = await env.DONATION_JOB_WORKFLOW.get(jobId);
  return await instance.status();
}

export async function operatorSchedulerEnsure(env: OperatorBindings, referenceTime: number) {
  return await getDonationScheduler(env).ensureAlarm(referenceTime);
}

export async function operatorSchedulerReschedule(env: OperatorBindings, referenceTime: number) {
  return await getDonationScheduler(env).reschedule(referenceTime);
}

export async function operatorSchedulerInspect(env: OperatorBindings) {
  return await getDonationScheduler(env).inspectAlarm();
}
