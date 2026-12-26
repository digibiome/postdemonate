import type { PrismaClient } from '@/database/resources/client';
import {
  AcknowledgementStatus,
  OverdueRunStatus,
  ReconciliationRunStatus,
  RemittanceStatus,
  ScheduledJobStatus,
} from '@/database/resources/enums';
import { selectDueScheduledTasks } from '@/system/scheduling';
import { discoverScheduledJobs } from '@/system/scheduling/jobs';
import { prepareJob, runJobPhase, type JobPhase } from '@/system/scheduling/phases';
import {
  createScheduledTask,
  getScheduledJobType,
  getTaskEntityId,
  isPhasedPipelineJob,
  parseScheduledJobInput,
  type ScheduledTaskInput,
} from '@/system/scheduling/types';

/** Starts the key of every job made by hand, which is how the records tell them apart. */
const MANUAL_KEY_PREFIX = 'ground-';
const MINUTE_MS = 60_000;
const MAX_MINUTES_AHEAD = 60;

export type ManualJobStep = JobPhase | 'prepare';

/** Something staff can act on, as opposed to a fault in the application. */
export class ManualJobError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ManualJobError';
  }
}

export function isManualJob(job: { inputJson: string }) {
  return parseScheduledJobInput(job.inputJson).key.startsWith(MANUAL_KEY_PREFIX);
}

/** Jobs that can move donations to a status their followers are told about. */
export const canNotifyFollowers = isPhasedPipelineJob;

/**
 * The first minute from now that no job of this kind uses or is due in. A job's ID holds
 * its minute, so taking a scheduled one would make the scheduler skip its own run. Jobs
 * that reconcile also share the minute's reconciliation tag, so they keep clear of each other.
 */
async function findFreeMinute(client: PrismaClient, input: ScheduledTaskInput, now: Date) {
  const first = Math.ceil(now.getTime() / MINUTE_MS) * MINUTE_MS;
  const reconciles = isPhasedPipelineJob(input.type);
  const entityKey = String(getTaskEntityId(input));
  const existing = await client.scheduledJobRun.findMany({
    where: {
      scheduledAt: { gte: new Date(first), lt: new Date(first + MAX_MINUTES_AHEAD * MINUTE_MS) },
    },
    select: { type: true, entityKey: true, scheduledAt: true, inputJson: true },
  });
  for (let offset = 0; offset < MAX_MINUTES_AHEAD; offset += 1) {
    const minute = new Date(first + offset * MINUTE_MS);
    const taken = existing.some(
      (job) =>
        job.scheduledAt.getTime() === minute.getTime() &&
        ((job.type === getScheduledJobType(input) && job.entityKey === entityKey) ||
          (reconciles && isPhasedPipelineJob(parseScheduledJobInput(job.inputJson).type))),
    );
    if (taken) continue;
    const due = await selectDueScheduledTasks(client, minute);
    const scheduled = due.some(
      (task) =>
        (task.type === input.type && task.entityKey === entityKey) ||
        (reconciles && isPhasedPipelineJob(task.type)),
    );
    if (!scheduled) return minute;
  }
  throw new ManualJobError('This job has no free minute in the next hour. Try again later.');
}

/** Records a job to run by hand, or returns the one that was started and not finished. */
export async function createManualJob(
  client: PrismaClient,
  input: ScheduledTaskInput,
  now = new Date(),
) {
  const unfinished = await client.scheduledJobRun.findFirst({
    where: {
      type: getScheduledJobType(input),
      entityKey: String(getTaskEntityId(input)),
      status: { notIn: [ScheduledJobStatus.COMPLETED, ScheduledJobStatus.FAILED] },
      inputJson: { contains: `"key":"${MANUAL_KEY_PREFIX}` },
    },
    orderBy: { scheduledAt: 'asc' },
    select: { id: true },
  });
  if (unfinished !== null) return unfinished.id;

  const minute = await findFreeMinute(client, input, now);
  const task = createScheduledTask(input, minute, `${MANUAL_KEY_PREFIX}${input.type}`);
  await discoverScheduledJobs(client, [task]);
  return task.jobId;
}

async function loadManualJob(client: PrismaClient, jobId: string) {
  const job = await client.scheduledJobRun.findUnique({
    where: { id: jobId },
    include: { reconciliationRun: true, overdueRun: true },
  });
  if (job === null) throw new ManualJobError(`There is no job ${jobId}.`);
  if (!isManualJob(job)) throw new ManualJobError(`${jobId} belongs to the scheduler.`);
  return job;
}

type JobProgress = {
  inputJson: string;
  status: ScheduledJobStatus;
  reconciliationRun: { status: ReconciliationRunStatus } | null;
  overdueRun: { status: OverdueRunStatus } | null;
};

/** The step a job is waiting for, read from its stored state. Null once it has ended. */
export function nextJobStep(job: JobProgress): ManualJobStep | null {
  if (job.status === ScheduledJobStatus.COMPLETED || job.status === ScheduledJobStatus.FAILED) {
    return null;
  }
  if (job.status === ScheduledJobStatus.DISCOVERED) return 'prepare';

  const { type } = parseScheduledJobInput(job.inputJson);
  if (!isPhasedPipelineJob(type)) {
    return job.status === ScheduledJobStatus.VERIFYING ? 'complete' : 'execute';
  }
  switch (job.reconciliationRun?.status) {
    case undefined:
      return 'reconciliation-header';
    case ReconciliationRunStatus.PREPARED:
    case ReconciliationRunStatus.RECORDING_CREDITS:
      return 'reconciliation-credits';
    case ReconciliationRunStatus.RECORDING_DEBITS:
      return 'reconciliation-debits';
    case ReconciliationRunStatus.UPDATING_ADVICES:
      return 'reconciliation-advices';
  }
  if (type === 'reconcile-trustee') return 'reconciliation-complete';
  if (job.overdueRun === null) return 'preliminary-finalize';
  return job.overdueRun.status === OverdueRunStatus.PRELIMINARY_RECONCILIATION ||
    job.overdueRun.status === OverdueRunStatus.MARKING_OVERDUE
    ? 'mark-overdue'
    : 'overdue-complete';
}

/**
 * Ends the current collection period at the job's minute. Rotation and issuance only act on
 * periods that have ended, so without this they would find nothing to do before the evening.
 */
async function endPeriodEarly(client: PrismaClient, jobId: string, now: Date) {
  const { inputJson } = await loadManualJob(client, jobId);
  const input = parseScheduledJobInput(inputJson);
  const minute = new Date(input.scheduledAt);
  if (input.type === 'rotate-acknowledgement') {
    await client.acknowledgement.updateMany({
      where: {
        partnershipId: input.partnershipId,
        status: AcknowledgementStatus.OPEN,
        closedBy: { gt: minute },
      },
      data: { closedBy: minute },
    });
  }
  if (input.type === 'issue-merchant-remittance') {
    const { merchantId } = input;
    // Acknowledgements without donations stay open when their remittance closes. Ending them
    // now makes the next donation open a new one instead of joining an issued remittance.
    await client.acknowledgement.updateMany({
      where: {
        partnership: { merchantId },
        status: AcknowledgementStatus.OPEN,
        closedBy: { gt: now },
      },
      data: { closedBy: now },
    });
    await client.remittance.updateMany({
      where: { merchantId, status: RemittanceStatus.OPEN, closedBy: { gt: minute } },
      data: { closedBy: minute },
    });
  }
}

/** Runs the job's next step and returns it, or null when nothing is left to run. */
export async function runNextJobStep(client: PrismaClient, jobId: string, now = new Date()) {
  const step = nextJobStep(await loadManualJob(client, jobId));
  if (step === null) return null;
  if (step === 'prepare') {
    await endPeriodEarly(client, jobId, now);
    await prepareJob(jobId, client);
  } else {
    await runJobPhase(jobId, step, client);
  }
  return step;
}

/** Runs every remaining step. Scheduled runs use the same steps, so either can finish a job. */
export async function finishManualJob(client: PrismaClient, jobId: string, now = new Date()) {
  let previous: ManualJobStep | null = null;
  for (;;) {
    const step = await runNextJobStep(client, jobId, now);
    if (step === null) break;
    if (step === previous) throw new Error(`Job ${jobId} did not get past ${step}`);
    previous = step;
  }
  const job = await loadManualJob(client, jobId);
  if (job.status === ScheduledJobStatus.FAILED) {
    throw new ManualJobError(`${jobId} failed: ${job.lastError ?? 'unknown error'}`);
  }
  return job;
}

export async function readManualJob(client: PrismaClient, jobId: string) {
  const job = await loadManualJob(client, jobId);
  return { type: parseScheduledJobInput(job.inputJson).type, nextStep: nextJobStep(job) };
}

/** The latest jobs, whoever started them, with the step each manual one is waiting for. */
export async function listRecentJobs(client: PrismaClient, take = 20) {
  const jobs = await client.scheduledJobRun.findMany({
    orderBy: { createdAt: 'desc' },
    take,
    include: { reconciliationRun: true, overdueRun: true },
  });
  return jobs.map((job) => {
    const manual = isManualJob(job);
    return {
      id: job.id,
      type: parseScheduledJobInput(job.inputJson).type,
      scheduledAt: job.scheduledAt,
      status: job.status,
      resultKey: job.resultKey,
      lastError: job.lastError,
      manual,
      nextStep: manual ? nextJobStep(job) : null,
    };
  });
}
