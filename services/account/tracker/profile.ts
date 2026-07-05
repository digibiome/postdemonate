import { prisma } from '@/libraries/prisma';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { findTrackerService, TRACKER_SERVICE_TAG } from '@/services/account/tracker/service';

export async function ensureTrackerProfileWithClient(client: TransactionClient, userId: string) {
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

export async function readTrackerProfile(userId: string) {
  return await prisma.trackerProfile.findFirst({
    where: { userId, service: { tag: TRACKER_SERVICE_TAG } },
    select: { id: true, serviceId: true, whatsappNotificationsEnabled: true },
  });
}
