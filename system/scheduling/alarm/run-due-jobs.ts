import type { PrismaClient } from '@/database/resources/client';
import { getPrisma } from '@/libraries/prisma';
import { keepProfilesCurrent } from '@/services/account/cleanup';
import { keepCampaignsCurrent } from '@/services/campaigns/upkeep';
import { selectDueScheduledTasks, selectNextScheduledAt } from '@/system/scheduling/alarm/due';
import { SCHEDULER_NAME, storeSchedulerState, utcMinute } from '@/system/scheduling/alarm/position';
import { loadRecoverableScheduledJobs } from '@/system/scheduling/queue/next';
import { runRecoverableJobs } from '@/system/scheduling/queue/run';
import { discoverScheduledJobs } from '@/system/scheduling/queue/store';
import { log } from '@/system/telemetry';

// Apart from `scheduler.ts`, which starts the workflow that calls this, so that the two files do
// not import each other.

const RECOVERY_DELAY_MS = 60_000;

/**
 * Processes one logical minute: discovers due jobs, runs the unfinished ones,
 * and persists the next unprocessed logical minute.
 */
export async function runDueJobs(logicalScheduledAt: string, client: PrismaClient = getPrisma()) {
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
