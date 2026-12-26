import { prisma } from '@/libraries/prisma';
import { ensureTrackerProfile } from '@/services/account/tracker/profile';

type PushSubscriptionInput = { endpoint: string; p256dh: string; auth: string };

export async function updateNotifications(userId: string, enabled: boolean) {
  const profile = await ensureTrackerProfile(userId);
  return await prisma.trackerProfile.update({
    where: { id: profile.id },
    data: { notificationsEnabled: enabled },
    select: { notificationsEnabled: true },
  });
}

/** Stores this browser's subscription. Subscribing also lifts an earlier pause. */
export async function savePushSubscription(
  userId: string,
  { endpoint, p256dh, auth }: PushSubscriptionInput,
) {
  await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: { userId, p256dh, auth },
    create: { userId, endpoint, p256dh, auth },
  });
  await updateNotifications(userId, true);
}

export async function receivesNotifications(userId: string) {
  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      pushSubscriptions: { some: {} },
      trackerProfiles: { none: { notificationsEnabled: false } },
    },
    select: { id: true },
  });
  return user !== null;
}
