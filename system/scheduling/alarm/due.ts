import { getFutureMatches, isTimeMatches } from '@datasert/cronjs-matcher';
import type { Database } from '@/libraries/prisma';
import { JOB_DEFINITIONS, type JobType } from '@/system/scheduling/jobs';
import { loadScheduleOwners } from '@/system/scheduling/alarm/owners';
import { createScheduledTask, taskInputFor } from '@/system/scheduling/queue/tasks';

type Schedule = { type: JobType; frequency: string; tasks: { id: number; key: string }[] };

/** Every schedule in the database, with what it starts when it is due. */
async function loadSchedules(client: Database) {
  const { merchants, trusteeAccounts } = await loadScheduleOwners(client);
  const schedules: Schedule[] = [];
  const add = (type: JobType, frequency: string | undefined, tasks: Schedule['tasks']) => {
    if (frequency !== undefined) schedules.push({ type, frequency, tasks });
  };
  for (const merchant of merchants) {
    for (const { type, schedule } of JOB_DEFINITIONS) {
      if (schedule.owner !== 'merchant') continue;
      add(type, schedule.frequency(merchant), schedule.tasks(merchant));
    }
  }
  for (const account of trusteeAccounts) {
    for (const { type, schedule } of JOB_DEFINITIONS) {
      if (schedule.owner !== 'trustee') continue;
      add(type, schedule.frequency(account), schedule.tasks(account));
    }
  }
  return schedules;
}

export async function selectDueScheduledTasks(client: Database, scheduledAt: Date) {
  const minute = scheduledAt.toISOString();
  return (await loadSchedules(client))
    .filter(({ frequency }) => isTimeMatches(frequency, minute))
    .flatMap(({ type, tasks }) =>
      tasks.map(({ id, key }) => createScheduledTask(taskInputFor(type, id), scheduledAt, key)),
    );
}

export async function selectNextScheduledAt(client: Database, from: Date, includeFrom = true) {
  const utcMinute = new Date(Math.floor(from.getTime() / 60_000) * 60_000);
  const startAt = new Date(utcMinute.getTime() + (includeFrom ? 0 : 60_000));
  const matches = (await loadSchedules(client)).map(({ frequency }) => {
    const match = getFutureMatches(frequency, {
      startAt: startAt.toISOString(),
      matchCount: 1,
    })[0];
    if (match === undefined) throw new Error(`Schedule has no future match: ${frequency}`);
    return new Date(match).getTime();
  });
  return new Date(Math.min(...matches));
}
