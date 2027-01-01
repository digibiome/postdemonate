import type { PrismaClient } from '@/database/resources/client';

// Where the alarm is set: the next minute to run, which `SchedulerState` holds.

export const SCHEDULER_NAME = 'donation-scheduler';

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
