import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';

export const TRACKER_SERVICE_TAG = 'KUL';

export async function findTrackerService(client: TransactionClient) {
  const service = await client.service.findFirst({
    where: { tag: TRACKER_SERVICE_TAG },
    select: { id: true },
  });
  if (!service) throw new Error(`Tracker service ${TRACKER_SERVICE_TAG} is not configured`);
  return service;
}
