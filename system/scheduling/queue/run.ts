import { setTimeout as wait } from 'node:timers/promises';
import type { PrismaClient } from '@/database/resources/client';
import { getPrisma } from '@/libraries/prisma';
import type { JobPhase } from '@/system/scheduling/jobs/shared/definition';
import { jobDefinition, type ScheduledJobPlan } from '@/system/scheduling/jobs';
import { loadScheduledJob, prepareScheduledJob } from '@/system/scheduling/queue/plans';
import { recordJobFailure } from '@/repositories/scheduled-job';
import { notifyFollowers } from '@/services/notification/followers';
import {
  filterRecoverableJobsForDispatch,
  loadRecoverableScheduledJobs,
} from '@/system/scheduling/queue/next';
import { log } from '@/system/telemetry';

/** A job that fails is tried once more in the same minute, and after that at the next one. */
const ATTEMPTS_PER_MINUTE = 2;
const RETRY_DELAY_MS = 1_000;
/** A Vercel function is stopped after 300 seconds, so no job starts later than this. */
const LAST_JOB_START_MS = 150_000;

/** The ordered phases that follow preparation for a job's plan. */
function jobPhasesFor(plan: ScheduledJobPlan) {
  const { steps, skips } = jobDefinition(plan.type);
  const phases = Object.keys(steps) as JobPhase[];
  return phases.filter((phase) => skips?.(plan, phase) !== true);
}

/** The ScheduledJobRun phase label recorded with failures, for operator diagnosis. */
const PHASE_LABELS: Record<JobPhase | 'prepare', string> = {
  prepare: 'PREPARED',
  execute: 'RUNNING',
  complete: 'COMPLETED',
  'reconciliation-header': 'PREPARED',
  'reconciliation-credits': 'RECORDING_CREDITS',
  'reconciliation-debits': 'RECORDING_DEBITS',
  'reconciliation-advices': 'UPDATING_ADVICES',
  'reconciliation-complete': 'VERIFYING',
  'preliminary-finalize': 'PRELIMINARY_RECONCILIATION',
  'mark-overdue': 'MARKING_OVERDUE',
  'overdue-complete': 'COMPLETED',
};

async function executePhase(client: PrismaClient, jobId: string, phase: JobPhase) {
  const { job, input, plan } = await loadScheduledJob(client, jobId);
  const { planJson } = job;
  if (planJson === null || plan === null) {
    throw new Error(`Scheduled job ${jobId} is not prepared`);
  }
  const step = jobDefinition(input.type).steps[phase];
  if (step === undefined) throw new Error(`Job ${jobId} has no phase ${phase}`);
  await step({ client, job: { ...job, planJson }, input, plan });
}

async function withFailureRecording<T>(
  client: PrismaClient,
  jobId: string,
  phase: JobPhase | 'prepare',
  operation: () => Promise<T>,
) {
  try {
    const result = await operation();
    log.info('scheduled job phase verified', { jobId, phase: PHASE_LABELS[phase] });
    return result;
  } catch (error) {
    try {
      await recordJobFailure(client, jobId, error);
    } catch (recordingError) {
      log.error('failed to record scheduled job failure', recordingError, {
        jobId,
        phase: PHASE_LABELS[phase],
      });
    }
    throw error;
  }
}

/** Freezes the job's immutable plan and returns the phases that remain. */
export async function prepareJob(jobId: string, client: PrismaClient = getPrisma()) {
  return await withFailureRecording(client, jobId, 'prepare', async () => {
    const plan = await prepareScheduledJob(client, jobId);
    return { type: plan.type, phases: jobPhasesFor(plan) };
  });
}

/** Runs one idempotent, verified phase of a prepared job. */
export async function runJobPhase(
  jobId: string,
  phase: JobPhase,
  client: PrismaClient = getPrisma(),
) {
  await withFailureRecording(client, jobId, phase, () => executePhase(client, jobId, phase));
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
export async function runRecoverableJobs(client: PrismaClient) {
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
