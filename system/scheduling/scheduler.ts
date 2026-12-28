import { start } from 'workflow/api';
import { HookConflictError } from 'workflow/errors';
import type { PrismaClient } from '@/database/resources/client';
import { getPrisma } from '@/libraries/prisma';
import { selectNextScheduledAt } from '@/system/scheduling';
import { loadRecoverableScheduledJobs } from '@/system/scheduling/dispatch';
import {
  alarmFor,
  SCHEDULER_NAME,
  schedulerRunToken,
  storeSchedulerState,
  utcMinute,
  type SchedulerReason,
} from '@/system/scheduling/minute';
import { isPreview } from '@/system/settings';
import { donationScheduler } from '@/workflows/scheduler';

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
 * deterministic and writes are idempotent. A preview is the exception: its
 * scheduler is usually off, so it leaves out the minutes that have passed.
 */
export async function ensureScheduler(
  referenceTime = Date.now(),
  client: PrismaClient = getPrisma(),
) {
  const referenceMinute = utcMinute(referenceTime);
  const [persisted, nextScheduledAt, recoverable] = await Promise.all([
    client.schedulerState.findUnique({ where: { id: SCHEDULER_NAME } }),
    selectNextScheduledAt(client, referenceMinute, true),
    loadRecoverableScheduledJobs(client, 1),
  ]);

  let logicalScheduledAt = recoverable.length > 0 ? referenceMinute : nextScheduledAt;
  let reason: SchedulerReason = recoverable.length > 0 ? 'recovery' : 'domain';
  const skipsPersisted =
    isPreview() && persisted !== null && persisted.logicalScheduledAt < referenceMinute;
  if (persisted && !skipsPersisted && persisted.logicalScheduledAt < logicalScheduledAt) {
    logicalScheduledAt = persisted.logicalScheduledAt;
    reason = persisted.reason as SchedulerReason;
  }

  const alarm = await storeSchedulerState(client, logicalScheduledAt, reason);
  const started = await startSchedulerRun(alarm.logicalScheduledAt);
  return { ...alarm, started };
}

/**
 * A donation needs the scheduler to progress, so this restarts the chain if it stopped. On a
 * preview it does nothing: an operator starts a run there when one is needed.
 */
export async function ensureSchedulerForDonation() {
  if (isPreview()) return;
  await ensureScheduler();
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
