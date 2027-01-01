import { start } from 'workflow/api';
import { HookConflictError } from 'workflow/errors';
import type { PrismaClient } from '@/database/resources/client';
import { getPrisma } from '@/libraries/prisma';
import { selectNextScheduledAt } from '@/system/scheduling/alarm/due';
import { loadRecoverableScheduledJobs } from '@/system/scheduling/queue/next';
import {
  alarmFor,
  SCHEDULER_NAME,
  schedulerRunToken,
  storeSchedulerState,
  utcMinute,
  type SchedulerReason,
} from '@/system/scheduling/alarm/position';
import { readJobSwitch } from '@/system/scheduling/alarm/switch';
import { donationScheduler } from '@/system/scheduling/alarm/workflow';
// Temporary: only workflows that the app imports are built. See the file.
import '@/workflows/scheduler';

/**
 * Starts the scheduler run for a logical minute unless another run already
 * owns it. Returns whether a new run was admitted.
 */
export async function startSchedulerRun(logicalScheduledAt: string) {
  try {
    await start(donationScheduler, [{ scheduledAt: logicalScheduledAt }], {
      hook: { token: schedulerRunToken(logicalScheduledAt) },
    });
    return true;
  } catch (error) {
    if (HookConflictError.is(error)) return false;
    throw error;
  }
}

/**
 * Points the scheduler chain at the earliest unprocessed minute and makes sure
 * a run owns it. Safe to call any time: the weekly watchdog, donation creation,
 * and schedule changes all call it. It never skips a persisted minute, so
 * missed minutes are replayed; replay is safe because job IDs are
 * deterministic and writes are idempotent. While staff have the jobs switched
 * off, it changes and starts nothing.
 */
export async function ensureScheduler(
  referenceTime = Date.now(),
  client: PrismaClient = getPrisma(),
) {
  if (!(await readJobSwitch(client, new Date(referenceTime))).on) {
    return { on: false as const, started: false };
  }
  const referenceMinute = utcMinute(referenceTime);
  const [persisted, nextScheduledAt, recoverable] = await Promise.all([
    client.schedulerState.findUnique({ where: { id: SCHEDULER_NAME } }),
    selectNextScheduledAt(client, referenceMinute, true),
    loadRecoverableScheduledJobs(client, 1),
  ]);

  let logicalScheduledAt = recoverable.length > 0 ? referenceMinute : nextScheduledAt;
  let reason: SchedulerReason = recoverable.length > 0 ? 'recovery' : 'domain';
  if (persisted && persisted.logicalScheduledAt < logicalScheduledAt) {
    logicalScheduledAt = persisted.logicalScheduledAt;
    reason = persisted.reason as SchedulerReason;
  }

  const alarm = await storeSchedulerState(client, logicalScheduledAt, reason);
  const started = await startSchedulerRun(alarm.logicalScheduledAt);
  return { on: true as const, ...alarm, started };
}

/**
 * Turns the scheduled jobs on or off. A run that is asleep finds out when it wakes up, and ends.
 *
 * Turning them on starts from the next minute with something due, not from the ones that passed
 * meanwhile. Each job works on everything that is waiting for it, so the first run of each kind
 * catches up, without repeating every hour that was missed.
 */
export async function switchJobs(
  on: boolean,
  client: PrismaClient = getPrisma(),
  now = new Date(),
) {
  const current = await readJobSwitch(client, now);
  if (current.on !== on) {
    const switched = { jobsOn: on, jobsSwitchedAt: now };
    const position = {
      logicalScheduledAt: await selectNextScheduledAt(client, utcMinute(now), true),
      reason: 'domain' satisfies SchedulerReason,
    };
    await client.schedulerState.upsert({
      where: { id: SCHEDULER_NAME },
      create: { id: SCHEDULER_NAME, ...position, ...switched },
      update: on ? { ...position, ...switched } : switched,
    });
  }
  return await ensureScheduler(now.getTime(), client);
}

/** Reads the persisted scheduler position, for operators and tests. */
export async function inspectScheduler(client: PrismaClient = getPrisma()) {
  const state = await client.schedulerState.findUnique({ where: { id: SCHEDULER_NAME } });
  return {
    state:
      state === null
        ? null
        : {
            logicalScheduledAt: state.logicalScheduledAt.toISOString(),
            reason: state.reason,
            updatedAt: state.updatedAt.toISOString(),
          },
    alarmAt: state === null ? null : alarmFor(state.logicalScheduledAt, 'domain').alarmAt,
  };
}
