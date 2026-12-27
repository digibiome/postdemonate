import type { Database } from '@/libraries/prisma';

export const TRACKER_SERVICE_TAG = 'KUL';

export async function findTrackerService(client: Database) {
  const service = await client.service.findFirst({
    where: { tag: TRACKER_SERVICE_TAG },
    select: { id: true },
  });
  if (!service) throw new Error(`Tracker service ${TRACKER_SERVICE_TAG} is not configured`);
  return service;
}
