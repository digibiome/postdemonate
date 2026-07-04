import { prisma } from '@/libraries/prisma';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';

export const TRACKER_SERVICE_TAG = 'KUL';

async function findTrackerService(client: TransactionClient) {
  const service = await client.service.findFirst({
    where: { tag: TRACKER_SERVICE_TAG },
    select: { id: true },
  });
  if (!service) throw new Error(`Tracker service ${TRACKER_SERVICE_TAG} is not configured`);
  return service;
}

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

export async function updateWhatsAppNotifications(userId: string, enabled: boolean) {
  const profile = await ensureTrackerProfile(userId);
  return await prisma.trackerProfile.update({
    where: { id: profile.id },
    data: { whatsappNotificationsEnabled: enabled },
    select: { whatsappNotificationsEnabled: true },
  });
}

export async function whatsappNotificationsEnabledWithClient(
  client: TransactionClient,
  userId: string,
  serviceId: number,
) {
  const profile = await client.trackerProfile.findUnique({
    where: { userId_serviceId: { userId, serviceId } },
    select: { whatsappNotificationsEnabled: true },
  });
  return profile?.whatsappNotificationsEnabled ?? false;
}

export async function whatsappNotificationsEnabled(userId: string, serviceId: number) {
  return await whatsappNotificationsEnabledWithClient(prisma, userId, serviceId);
}
