import { DurableObject } from 'cloudflare:workers';
import { createPrismaClient } from '@/libraries/prisma';
import {
  discoverScheduledJobs,
  filterRecoverableJobsForDispatch,
  loadRecoverableScheduledJobs,
} from '@/system/scheduling/jobs';
import { selectDueScheduledTasks, selectNextScheduledAt } from '@/system/scheduling';

const SCHEDULER_NAME = 'donation-scheduler';
const ALARM_STATE_KEY = 'scheduler-alarm-v1';
const RECOVERY_DELAY_MS = 60_000;

type ScheduledJobParams = { jobId: string };
type AlarmReason = 'domain' | 'recovery' | 'retry';

type SchedulerAlarmState = {
  version: 1;
  logicalScheduledAt: string;
  reason: AlarmReason;
  updatedAt: string;
};

type RecoverableJob = Awaited<ReturnType<typeof loadRecoverableScheduledJobs>>[number];

function isMissingWorkflowInstance(error: unknown) {
  return error instanceof Error && error.message.includes('instance.not_found');
}

async function readWorkflowStatus(workflow: Workflow<ScheduledJobParams>, instanceId: string) {
  try {
    const instance = await workflow.get(instanceId);
    return await instance.status();
  } catch (error) {
    if (isMissingWorkflowInstance(error)) return { status: 'unknown' as const };
    throw error;
  }
}

function utcMinute(timestamp: Date | number) {
  const milliseconds = timestamp instanceof Date ? timestamp.getTime() : timestamp;
  if (!Number.isFinite(milliseconds)) throw new Error('Invalid scheduler timestamp');
  return new Date(Math.floor(milliseconds / 60_000) * 60_000);
}

async function withPrisma<T>(
  database: D1Database,
  operation: (client: ReturnType<typeof createPrismaClient>) => Promise<T>,
) {
  // Discovery is deterministic and read back after writes, so scheduler
  // operations explicitly tolerate Prisma's non-atomic D1 writes.
  const client = createPrismaClient(database, { acknowledgeNonAtomicWrites: true });
  try {
    return await operation(client);
  } finally {
    await client.$disconnect();
  }
}

async function dispatchScheduledJobs(
  workflow: Workflow<ScheduledJobParams>,
  jobs: RecoverableJob[],
  scheduledAt: Date,
) {
  const create: WorkflowInstanceCreateOptions<ScheduledJobParams>[] = [];
  let active = 0;
  let resumed = 0;
  let restarted = 0;

  const dispatchableJobs = filterRecoverableJobsForDispatch(jobs);
  const skipped = jobs.length - dispatchableJobs.length;

  for (const job of dispatchableJobs) {
    const { status } = await readWorkflowStatus(workflow, job.id);
    switch (status) {
      case 'queued':
      case 'running':
      case 'waiting':
      case 'waitingForPause':
        active += 1;
        break;
      case 'paused':
        try {
          const instance = await workflow.get(job.id);
          await instance.resume();
          resumed += 1;
        } catch (error) {
          if (!isMissingWorkflowInstance(error)) throw error;
          create.push({ id: job.id, params: { jobId: job.id } });
        }
        break;
      case 'errored':
      case 'terminated':
      case 'complete':
        try {
          const instance = await workflow.get(job.id);
          await instance.restart();
          restarted += 1;
        } catch (error) {
          if (!isMissingWorkflowInstance(error)) throw error;
          create.push({ id: job.id, params: { jobId: job.id } });
        }
        break;
      case 'unknown':
        create.push({ id: job.id, params: { jobId: job.id } });
        break;
    }
  }

  if (create.length > 0) {
    try {
      await workflow.createBatch(create);
    } catch (error) {
      // Deterministic instance IDs make a concurrent create harmless. Re-read
      // after a batch race and create only IDs that are still absent.
      for (const options of create) {
        if (options.id === undefined) continue;
        if ((await readWorkflowStatus(workflow, options.id)).status !== 'unknown') continue;
        try {
          await workflow.create(options);
        } catch (createError) {
          if ((await readWorkflowStatus(workflow, options.id)).status === 'unknown') {
            throw createError;
          }
        }
      }
      console.warn(
        JSON.stringify({
          message: 'child workflow batch raced another dispatcher',
          scheduledAt: scheduledAt.toISOString(),
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  }

  return { active, resumed, restarted, created: create.length, skipped };
}

export class DonationScheduler extends DurableObject<CloudflareEnv> {
  private operationQueue: Promise<void> = Promise.resolve();

  private serialize<T>(operation: () => Promise<T>) {
    const result = this.operationQueue.then(operation, operation);
    this.operationQueue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  private async storeAlarm(logicalScheduledAt: Date, actualAlarmAt: Date, reason: AlarmReason) {
    const state: SchedulerAlarmState = {
      version: 1,
      logicalScheduledAt: utcMinute(logicalScheduledAt).toISOString(),
      reason,
      updatedAt: new Date().toISOString(),
    };
    await this.ctx.storage.put(ALARM_STATE_KEY, state);
    await this.ctx.storage.setAlarm(actualAlarmAt);
    return {
      logicalScheduledAt: state.logicalScheduledAt,
      alarmAt: actualAlarmAt.toISOString(),
      reason,
    };
  }

  private async calculateAlarm(referenceTime: number) {
    const referenceMinute = utcMinute(referenceTime);
    const persisted = await this.ctx.storage.get<SchedulerAlarmState>(ALARM_STATE_KEY);
    const { nextScheduledAt, recoverable } = await withPrisma(this.env.DB, async (client) => {
      const [next, jobs] = await Promise.all([
        selectNextScheduledAt(client, referenceMinute, true),
        loadRecoverableScheduledJobs(client, 1),
      ]);
      return { nextScheduledAt: next, recoverable: jobs.length > 0 };
    });

    let logicalScheduledAt = recoverable ? referenceMinute : nextScheduledAt;
    let reason: AlarmReason = recoverable ? 'recovery' : 'domain';
    if (persisted?.version === 1) {
      try {
        const persistedScheduledAt = utcMinute(new Date(persisted.logicalScheduledAt));
        // The persisted time is the next unprocessed logical minute. Never
        // advance past it during watchdog repair; replay is safe because D1
        // job IDs are deterministic and writes are idempotent.
        if (persistedScheduledAt < logicalScheduledAt) {
          logicalScheduledAt = persistedScheduledAt;
          reason = persisted.reason;
        }
      } catch (error) {
        console.error(
          JSON.stringify({
            message: 'ignored invalid durable scheduler alarm state',
            scheduler: SCHEDULER_NAME,
            error: error instanceof Error ? error.message : String(error),
          }),
        );
      }
    }
    const actualAlarmAt = new Date(Math.max(Date.now(), logicalScheduledAt.getTime()));
    return await this.storeAlarm(logicalScheduledAt, actualAlarmAt, reason);
  }

  ensureAlarm(referenceTime = Date.now()) {
    return this.serialize(async () => await this.calculateAlarm(referenceTime));
  }

  reschedule(referenceTime = Date.now()) {
    return this.serialize(async () => await this.calculateAlarm(referenceTime));
  }

  inspectAlarm() {
    return this.serialize(async () => {
      const [state, alarmAt] = await Promise.all([
        this.ctx.storage.get<SchedulerAlarmState>(ALARM_STATE_KEY),
        this.ctx.storage.getAlarm(),
      ]);
      return {
        state: state ?? null,
        alarmAt: alarmAt === null ? null : new Date(alarmAt).toISOString(),
      };
    });
  }

  async alarm(alarmInfo?: AlarmInvocationInfo) {
    await this.serialize(async () => {
      const persisted = await this.ctx.storage.get<SchedulerAlarmState>(ALARM_STATE_KEY);
      const fallbackTime = alarmInfo?.scheduledTime ?? Date.now();
      const scheduledAt = utcMinute(
        persisted === undefined ? fallbackTime : new Date(persisted.logicalScheduledAt),
      );

      try {
        const { discovered, jobs } = await withPrisma(this.env.DB, async (client) => {
          const tasks = await selectDueScheduledTasks(client, scheduledAt);
          await discoverScheduledJobs(client, tasks);
          return {
            discovered: tasks.map(({ jobId, type }) => ({ jobId, type })),
            jobs: await loadRecoverableScheduledJobs(client, 100),
          };
        });
        const dispatch = await dispatchScheduledJobs(
          this.env.DONATION_JOB_WORKFLOW,
          jobs,
          scheduledAt,
        );
        const { nextScheduledAt, hasRecoverableJobs } = await withPrisma(
          this.env.DB,
          async (client) => {
            const [next, recoverable] = await Promise.all([
              selectNextScheduledAt(client, scheduledAt, false),
              loadRecoverableScheduledJobs(client, 1),
            ]);
            return { nextScheduledAt: next, hasRecoverableJobs: recoverable.length > 0 };
          },
        );
        const recoveryAt = utcMinute(Date.now() + RECOVERY_DELAY_MS);
        const logicalScheduledAt =
          hasRecoverableJobs && recoveryAt < nextScheduledAt ? recoveryAt : nextScheduledAt;
        const reason: AlarmReason =
          hasRecoverableJobs && recoveryAt < nextScheduledAt ? 'recovery' : 'domain';
        const nextAlarm = await this.storeAlarm(
          logicalScheduledAt,
          new Date(Math.max(Date.now(), logicalScheduledAt.getTime())),
          reason,
        );

        console.dir({
          message: 'durable scheduler alarm completed',
          scheduler: SCHEDULER_NAME,
          scheduledAt: scheduledAt.toISOString(),
          discovered: discovered.length,
          recoverable: jobs.length,
          ...dispatch,
          nextAlarm,
        });
      } catch (error) {
        const retryAt = new Date(Date.now() + RECOVERY_DELAY_MS);
        try {
          await this.storeAlarm(scheduledAt, retryAt, 'retry');
        } catch (alarmError) {
          console.error(
            JSON.stringify({
              message: 'durable scheduler failed to persist its retry alarm',
              scheduler: SCHEDULER_NAME,
              scheduledAt: scheduledAt.toISOString(),
              error: error instanceof Error ? error.message : String(error),
              alarmError: alarmError instanceof Error ? alarmError.message : String(alarmError),
            }),
          );
          throw error;
        }
        console.error(
          JSON.stringify({
            message: 'durable scheduler alarm failed and was rescheduled',
            scheduler: SCHEDULER_NAME,
            scheduledAt: scheduledAt.toISOString(),
            retryAt: retryAt.toISOString(),
            isRetry: alarmInfo?.isRetry ?? false,
            retryCount: alarmInfo?.retryCount ?? 0,
            error: error instanceof Error ? error.message : String(error),
          }),
        );
      }
    });
  }
}

export function getDonationScheduler(env: Pick<CloudflareEnv, 'DONATION_SCHEDULER'>) {
  return env.DONATION_SCHEDULER.getByName(SCHEDULER_NAME);
}

export async function rescheduleDonationScheduler(
  env: Pick<CloudflareEnv, 'DONATION_SCHEDULER'>,
  referenceTime = Date.now(),
) {
  return await getDonationScheduler(env).reschedule(referenceTime);
}
