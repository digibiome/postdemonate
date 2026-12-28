import { setTimeout as wait } from 'node:timers/promises';
import type { PrismaClient } from '@/database/resources/client';
import { getPrisma } from '@/libraries/prisma';
import { keepProfilesCurrent } from '@/services/account/cleanup';
import { keepCampaignsCurrent } from '@/services/campaigns/upkeep';
import { notifyFollowers } from '@/services/notification/followers';
import {
  discoverScheduledJobs,
  filterRecoverableJobsForDispatch,
  loadRecoverableScheduledJobs,
} from '@/system/scheduling/dispatch';
import { selectDueScheduledTasks, selectNextScheduledAt } from '@/system/scheduling';
import { prepareJob, runJobPhase } from '@/system/scheduling/phases';
import { log } from '@/system/telemetry';

// Apart from `scheduler.ts`, which starts the workflow that calls this, so that the two files do
// not import each other.

export const SCHEDULER_NAME = 'donation-scheduler';
const RECOVERY_DELAY_MS = 60_000;
/** A job that fails is tried once more in the same minute, and after that at the next one. */
const ATTEMPTS_PER_MINUTE = 2;
const RETRY_DELAY_MS = 1_000;
/** A Vercel function is stopped after 300 seconds, so no job starts later than this. */
const LAST_JOB_START_MS = 150_000;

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

/** Tells followers what the job changed. A problem with that never fails a financial job. */
async function notifyAfterJob(client: PrismaClient) {
  try {
    await notifyFollowers(client);
  } catch (error) {
    log.error('Failed to notify followers', error);
  }
}

/**
 * Runs a job from its first phase to its last, and returns whether it completed. Every phase is
 * idempotent, so a job that stopped halfway goes through all of them again.
 */
async function runJob(client: PrismaClient, jobId: string) {
  try {
    const { phases } = await prepareJob(jobId, client);
    for (const phase of phases) await runJobPhase(jobId, phase, client);
  } catch {
    // The failure is logged and counted on the job, which is given up after too many.
    return false;
  }
  await notifyAfterJob(client);
  return true;
}

/**
 * Runs the unfinished jobs one after another. It looks again after every job, because one that
 * completes can make way for the next. What is left stays recoverable, so the scheduler comes
 * back for it a minute later.
 */
async function runRecoverableJobs(client: PrismaClient) {
  const startedAt = Date.now();
  const attempts = new Map<string, number>();
  let completed = 0;
  while (Date.now() - startedAt < LAST_JOB_START_MS) {
    const jobs = await loadRecoverableScheduledJobs(client, 100);
    const job = filterRecoverableJobsForDispatch(jobs).find(
      ({ id }) => (attempts.get(id) ?? 0) < ATTEMPTS_PER_MINUTE,
    );
    if (job === undefined) break;
    const earlier = attempts.get(job.id) ?? 0;
    if (earlier > 0) await wait(RETRY_DELAY_MS);
    attempts.set(job.id, earlier + 1);
    if (await runJob(client, job.id)) completed += 1;
  }
  return { completed, unfinished: attempts.size - completed };
}

/**
 * Processes one logical minute: discovers due jobs, runs the unfinished ones,
 * and persists the next unprocessed logical minute.
 */
export async function processSchedulerMinute(
  logicalScheduledAt: string,
  client: PrismaClient = getPrisma(),
) {
  const scheduledAt = utcMinute(new Date(logicalScheduledAt));
  const tasks = await selectDueScheduledTasks(client, scheduledAt);
  await discoverScheduledJobs(client, tasks);
  const ran = await runRecoverableJobs(client);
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
    ...ran,
    next,
  });
  return next;
}
