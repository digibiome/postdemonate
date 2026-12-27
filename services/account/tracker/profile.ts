import { prisma } from '@/libraries/prisma';
import type { Database } from '@/libraries/prisma';
import { findTrackerService } from '@/services/account/tracker/service';

export async function ensureTrackerProfileWithClient(client: Database, userId: string) {
  const service = await findTrackerService(client);
  return await client.trackerProfile.upsert({
    where: { userId_serviceId: { userId, serviceId: service.id } },
    update: {},
    create: { userId, serviceId: service.id },
  });
}

export async function ensureTrackerProfile(userId: string) {
  return await ensureTrackerProfileWithClient(prisma, userId);
}
