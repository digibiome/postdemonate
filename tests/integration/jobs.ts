import { expect } from 'vitest';
import type { PrismaClient } from '@/database/resources/client';
import {
  filterRecoverableJobsForDispatch,
  loadRecoverableScheduledJobs,
} from '@/system/scheduling/queue/next';
import { discoverScheduledJobs } from '@/system/scheduling/queue/store';
import type { JobPhase } from '@/system/scheduling/jobs/shared/definition';
import type { ScheduledJobPlan } from '@/system/scheduling/jobs';
import { prepareJob, runJobPhase } from '@/system/scheduling/queue/run';
import { parseScheduledJobPlan } from '@/system/scheduling/queue/plans';
import { createScheduledTask, type ScheduledTaskInput } from '@/system/scheduling/queue/tasks';

// These helpers only call what the live workflow and scheduler call. Keep job steps out of them.

/** Stores a job the way the scheduler does when it is due, and returns its ID. */
export async function scheduleJob(
  client: PrismaClient,
  input: ScheduledTaskInput,
  scheduledAt: Date | string,
) {
  const task = createScheduledTask(input, new Date(scheduledAt), 'test');
  await discoverScheduledJobs(client, [task]);
  return task.jobId;
}

/** Prepares a job and returns the plan it stored. */
export async function prepareJobPlan<T extends ScheduledJobPlan['type']>(
  client: PrismaClient,
  jobId: string,
  type: T,
) {
  await prepareJob(jobId, client);
  const plan = parseScheduledJobPlan((await readJob(client, jobId)).planJson!);
  expect(plan.type).toBe(type);
  return plan as Extract<ScheduledJobPlan, { type: T }>;
}

export async function runPhases(client: PrismaClient, jobId: string, phases: JobPhase[]) {
  for (const phase of phases) await runJobPhase(jobId, phase, client);
}

/** Runs every phase of a job in the order of the live workflow. */
export async function runJob(client: PrismaClient, jobId: string) {
  const { phases } = await prepareJob(jobId, client);
  await runPhases(client, jobId, phases);
}

/** Runs one phase twice at once. One attempt may fail, as it would be retried, but not both. */
export async function runPhaseTwiceAtOnce(client: PrismaClient, jobId: string, phase: JobPhase) {
  const attempts = await Promise.allSettled([
    runJobPhase(jobId, phase, client),
    runJobPhase(jobId, phase, client),
  ]);
  expect(attempts).toContainEqual(expect.objectContaining({ status: 'fulfilled' }));
}

export async function readJob(client: PrismaClient, jobId: string) {
  return await client.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
}

/** The IDs of the jobs the scheduler would start now, in order. */
export async function dispatchableJobIds(client: PrismaClient) {
  const jobs = await loadRecoverableScheduledJobs(client);
  return filterRecoverableJobsForDispatch(jobs).map(({ id }) => id);
}
