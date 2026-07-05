import { prisma } from '@/libraries/prisma';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { ensureTrackerProfile } from '@/services/account/tracker/profile';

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
