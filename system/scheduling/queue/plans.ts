import { z } from 'zod';
import { ScheduledJobStatus } from '@/database/resources/enums';
import type { Database } from '@/libraries/prisma';
import { isJobType, jobDefinition, type ScheduledJobPlan } from '@/system/scheduling/jobs';
import { parseScheduledJobInput } from '@/system/scheduling/queue/tasks';

export function parseScheduledJobPlan(planJson: string): ScheduledJobPlan {
  const stored: unknown = JSON.parse(planJson);
  const type = typeof stored === 'object' && stored !== null && 'type' in stored && stored.type;
  if (!isJobType(type)) throw new Error('Unknown persisted scheduled job plan type');
  const plan = jobDefinition(type).plan.safeParse(stored);
  if (!plan.success) throw new Error(`Invalid ${type} plan: ${z.prettifyError(plan.error)}`);
  return plan.data;
}

/** Loads a job with its input, and its plan once it has one. */
export async function loadScheduledJob(client: Database, jobId: string) {
  const job = await client.scheduledJobRun.findUnique({ where: { id: jobId } });
  if (job === null) throw new Error(`Scheduled job ${jobId} does not exist`);
  const input = parseScheduledJobInput(job.inputJson);
  if (input.jobId !== job.id) throw new Error(`Scheduled job ${jobId} input mismatch`);
  const plan = job.planJson === null ? null : parseScheduledJobPlan(job.planJson);
  if (plan !== null && plan.type !== input.type) {
    throw new Error(`Scheduled job ${jobId} plan type mismatch`);
  }
  return { job, input, plan };
}

/** Plans a job, or returns the plan it has. A stored plan never changes. */
export async function prepareScheduledJob(
  client: Database,
  jobId: string,
): Promise<ScheduledJobPlan> {
  const { job, input, plan: stored } = await loadScheduledJob(client, jobId);
  let { planJson } = job;
  if (planJson === null) {
    const data = await jobDefinition(input.type).prepare(client, input);
    planJson = JSON.stringify({ version: 1, type: input.type, ...data });
    await client.scheduledJobRun.updateMany({
      where: { id: jobId, planJson: null, status: ScheduledJobStatus.DISCOVERED },
      data: { planJson, status: ScheduledJobStatus.PREPARED },
    });
  }
  const persisted = await client.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
  // Another attempt may have stored a plan meanwhile.
  if (persisted.planJson !== planJson) throw new Error(`Scheduled job ${jobId} plan changed`);
  if (persisted.status === ScheduledJobStatus.DISCOVERED) {
    await client.scheduledJobRun.updateMany({
      where: { id: jobId, status: ScheduledJobStatus.DISCOVERED },
      data: { status: ScheduledJobStatus.PREPARED },
    });
  }
  return stored ?? parseScheduledJobPlan(planJson);
}
