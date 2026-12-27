import { start } from 'workflow/api';
import { HookConflictError } from 'workflow/errors';
import type { PrismaClient } from '@/database/resources/client';
import { getPrisma } from '@/libraries/prisma';
import { keepProfilesCurrent } from '@/services/account/cleanup';
import { keepCampaignsCurrent } from '@/services/campaigns/upkeep';
import {
  discoverScheduledJobs,
  filterRecoverableJobsForDispatch,
  loadRecoverableScheduledJobs,
  type RecoverableJob,
} from '@/system/scheduling/dispatch';
import { selectDueScheduledTasks, selectNextScheduledAt } from '@/system/scheduling';
import { donationJob } from '@/workflows/job';
import { log } from '@/system/telemetry';

// Apart from `scheduler.ts`, which starts the workflow that calls this, so that the two files do
// not import each other.

export const SCHEDULER_NAME = 'donation-scheduler';
const RECOVERY_DELAY_MS = 60_000;

export type SchedulerReason = 'domain' | 'recovery' | 'retry';

export type SchedulerAlarm = {
  logicalScheduledAt: string;
  alarmAt: string;
  reason: SchedulerReason;
};

export function utcMinute(timestamp: Date | number) {
  const milliseconds = timestamp instanceof Date ? timestamp.getTime() : timestamp;
  if (!Number.isFinite(milliseconds)) throw new Error('Invalid scheduler timestamp');
  return new Date(Math.floor(milliseconds / 60_000) * 60_000);
}

/** One scheduler run may own a logical minute; duplicates merge into the owner. */
export function schedulerRunToken(logicalScheduledAt: string) {
  return `${SCHEDULER_NAME}:${logicalScheduledAt}`;
}

/** One workflow run may execute a scheduled job at a time. */
export function scheduledJobRunToken(jobId: string) {
  return `scheduled-job:${jobId}`;
}

export function alarmFor(logicalScheduledAt: Date, reason: SchedulerReason): SchedulerAlarm {
  return {
    logicalScheduledAt: logicalScheduledAt.toISOString(),
    alarmAt: new Date(Math.max(Date.now(), logicalScheduledAt.getTime())).toISOString(),
    reason,
  };
}

export async function storeSchedulerState(
  client: PrismaClient,
  logicalScheduledAt: Date,
  reason: SchedulerReason,
) {
  const data = { logicalScheduledAt: utcMinute(logicalScheduledAt), reason };
  await client.schedulerState.upsert({
    where: { id: SCHEDULER_NAME },
    create: { id: SCHEDULER_NAME, ...data },
    update: data,
  });
  return alarmFor(data.logicalScheduledAt, reason);
}

/**
 * Starts one workflow run per dispatchable job. A job whose previous run is
 * still active keeps it; one whose run ended without completing gets a new run.
 */
export async function dispatchScheduledJobs(jobs: RecoverableJob[]) {
  const dispatchable = filterRecoverableJobsForDispatch(jobs);
  let created = 0;
  let active = 0;
  for (const job of dispatchable) {
    try {
      await start(donationJob, [job.id], { hook: { token: scheduledJobRunToken(job.id) } });
      created += 1;
    } catch (error) {
      if (!HookConflictError.is(error)) throw error;
      active += 1;
    }
  }
  return { created, active, skipped: jobs.length - dispatchable.length };
}

/**
 * Processes one logical minute: discovers due jobs, dispatches recoverable
 * jobs, and persists the next unprocessed logical minute.
 */
export async function processSchedulerMinute(
  logicalScheduledAt: string,
  client: PrismaClient = getPrisma(),
) {
  const scheduledAt = utcMinute(new Date(logicalScheduledAt));
  const tasks = await selectDueScheduledTasks(client, scheduledAt);
  await discoverScheduledJobs(client, tasks);
  const jobs = await loadRecoverableScheduledJobs(client, 100);
  const dispatch = await dispatchScheduledJobs(jobs);
  await keepCampaignsCurrent(client, scheduledAt);
  await keepProfilesCurrent(client, scheduledAt);

  const [nextScheduledAt, recoverable] = await Promise.all([
    selectNextScheduledAt(client, scheduledAt, false),
    loadRecoverableScheduledJobs(client, 1),
  ]);
  const recoveryAt = utcMinute(Date.now() + RECOVERY_DELAY_MS);
  const recover = recoverable.length > 0 && recoveryAt < nextScheduledAt;
  const next = await storeSchedulerState(
    client,
    recover ? recoveryAt : nextScheduledAt,
    recover ? 'recovery' : 'domain',
  );

  log.info('scheduler minute completed', {
    scheduler: SCHEDULER_NAME,
    scheduledAt: scheduledAt.toISOString(),
    discovered: tasks.length,
    recoverable: jobs.length,
    ...dispatch,
    next,
  });
  return next;
}
