import { ScheduledJobStatus, ScheduledJobType } from '@/database/resources/enums';
import type { Database } from '@/libraries/prisma';
import { JOB_DEFINITIONS } from '@/system/scheduling/jobs';
import { ACTIVE_JOB_STATUSES, FINISHED_JOB_STATUSES } from '@/repositories/scheduled-job';
import {
  getScheduledJobType,
  serializeScheduledJobInput,
  type ScheduledTask,
} from '@/system/scheduling/types';

export async function discoverScheduledJobs(client: Database, tasks: ScheduledTask[]) {
  for (const task of tasks) {
    const inputJson = serializeScheduledJobInput(task);
    let job;
    try {
      job = await client.scheduledJobRun.create({
        data: {
          id: task.jobId,
          type: getScheduledJobType(task),
          entityKey: task.entityKey,
          scheduledAt: new Date(task.scheduledAt),
          inputJson,
        },
      });
    } catch (error) {
      // The deterministic primary key arbitrates concurrent discovery. A
      // matching readback means another dispatcher won safely.
      job = await client.scheduledJobRun.findUnique({ where: { id: task.jobId } });
      if (job === null) throw error;
    }
    if (
      job.inputJson !== inputJson ||
      job.type !== getScheduledJobType(task) ||
      job.entityKey !== task.entityKey ||
      job.scheduledAt.toISOString() !== task.scheduledAt
    ) {
      throw new Error(`Scheduled job identity collision for ${task.jobId}`);
    }
  }
}

export type RecoverableJob = Awaited<ReturnType<typeof loadRecoverableScheduledJobs>>[number];

const DISPATCH_ORDER = { first: 0, 'after-issuing': 1, 'after-payments': 2 };

function dispatchOrder(type: ScheduledJobType) {
  const definition = JOB_DEFINITIONS.find(({ recordType }) => recordType === type);
  return definition === undefined ? 0 : DISPATCH_ORDER[definition.dispatchOrder];
}

function compareRecoverableJobsForDispatch(left: RecoverableJob, right: RecoverableJob) {
  const scheduledDiff = left.scheduledAt.getTime() - right.scheduledAt.getTime();
  if (scheduledDiff !== 0) return scheduledDiff;
  if (left.entityKey === right.entityKey) {
    const orderDiff = dispatchOrder(left.type) - dispatchOrder(right.type);
    if (orderDiff !== 0) return orderDiff;
  }
  const updatedDiff = left.updatedAt.getTime() - right.updatedAt.getTime();
  if (updatedDiff !== 0) return updatedDiff;
  return left.id.localeCompare(right.id);
}

export async function loadRecoverableScheduledJobs(client: Database, take = 100) {
  return await client.scheduledJobRun.findMany({
    where: { status: { notIn: FINISHED_JOB_STATUSES } },
    orderBy: [{ updatedAt: 'asc' }, { scheduledAt: 'asc' }],
    take: Math.min(take, 100),
    select: {
      id: true,
      status: true,
      failureCount: true,
      type: true,
      entityKey: true,
      scheduledAt: true,
      updatedAt: true,
    },
  });
}

export function filterRecoverableJobsForDispatch(jobs: RecoverableJob[]) {
  const activeReconciliationByEntity = new Map<string, string>();
  for (const job of jobs) {
    if (
      job.type === ScheduledJobType.RECONCILIATION &&
      ACTIVE_JOB_STATUSES.includes(job.status) &&
      !activeReconciliationByEntity.has(job.entityKey)
    ) {
      activeReconciliationByEntity.set(job.entityKey, job.id);
    }
  }

  // Collection jobs of one minute share a reconciliation, so they run one after another: the
  // one already under way, or else the first by minute and ID. The rest stay recoverable, and
  // the scheduler comes back for them every minute.
  const [collection] = jobs
    .filter(({ type }) => type === ScheduledJobType.REMITTANCE_OVERDUE_COLLECTION)
    .sort(
      (left, right) =>
        Number(left.status === ScheduledJobStatus.DISCOVERED) -
          Number(right.status === ScheduledJobStatus.DISCOVERED) ||
        left.scheduledAt.getTime() - right.scheduledAt.getTime() ||
        left.id.localeCompare(right.id),
    );

  return jobs
    .filter((job) => {
      if (job.type === ScheduledJobType.REMITTANCE_OVERDUE_COLLECTION) {
        return job.id === collection.id;
      }
      if (job.type !== ScheduledJobType.RECONCILIATION) return true;
      const activeJobId = activeReconciliationByEntity.get(job.entityKey);
      return activeJobId === undefined || activeJobId === job.id;
    })
    .sort(compareRecoverableJobsForDispatch);
}
