import type { PrismaClient } from '@/database/resources/client';
import { getPrisma } from '@/libraries/prisma';
import { SCHEDULER_NAME } from '@/system/scheduling/alarm/position';
import { isPreview } from '@/system/settings';

/** A preview that everyone forgot about must not go on using the workflow events of the demo. */
const PREVIEW_STAYS_ON_MS = 24 * 60 * 60 * 1000;

type JobSwitch = {
  on: boolean;
  /** When a preview turns itself off. */
  until?: Date;
};

/**
 * Whether scheduled jobs run on this site. Each site has its own database, so each has its own
 * switch. Until staff use it, it is on everywhere except on previews.
 */
export async function readJobSwitch(
  client: PrismaClient = getPrisma(),
  now = new Date(),
): Promise<JobSwitch> {
  const state = await client.schedulerState.findUnique({
    where: { id: SCHEDULER_NAME },
    select: { jobsOn: true, jobsSwitchedAt: true },
  });
  const on = state?.jobsOn ?? !isPreview();
  if (!on || !isPreview()) return { on };
  const until = new Date((state?.jobsSwitchedAt?.getTime() ?? 0) + PREVIEW_STAYS_ON_MS);
  return until > now ? { on, until } : { on: false };
}
