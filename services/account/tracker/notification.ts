import { prisma } from '@/libraries/prisma';
import { sendPush } from '@/libraries/web-push/client';
import { recordAttempt } from '@/services/account/attempts';
import { ensureTrackerProfile } from '@/services/account/tracker/profile';

type PushSubscriptionInput = { endpoint: string; p256dh: string; auth: string; browser?: string };

const MAX_TEST_NOTIFICATIONS = 5;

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
  { endpoint, p256dh, auth, browser }: PushSubscriptionInput,
) {
  await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: { userId, p256dh, auth, browser },
    create: { userId, endpoint, p256dh, auth, browser },
  });
  await updateNotifications(userId, true);
}

export async function removePushSubscription(userId: string, endpoint: string) {
  await prisma.pushSubscription.deleteMany({ where: { userId, endpoint } });
}

/** Whether updates reach the browser behind this endpoint; other browsers do not count. */
export async function receivesNotifications(userId: string, endpoint: string) {
  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      pushSubscriptions: { some: { endpoint } },
      trackerProfiles: { none: { notificationsEnabled: false } },
    },
    select: { id: true },
  });
  return user !== null;
}

/** Names a browser that subscribed before names were saved. */
export async function namePushSubscription(userId: string, endpoint: string, browser: string) {
  await prisma.pushSubscription.updateMany({
    where: { userId, endpoint, browser: null },
    data: { browser },
  });
}

export async function listPushSubscriptions(userId: string) {
  return await prisma.pushSubscription.findMany({
    where: { userId },
    select: { endpoint: true, browser: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });
}

/** Sends a test to one of the person's own browsers. `expired` also forgets that browser. */
export async function sendTestNotification(userId: string, endpoint: string, url: string) {
  const subscription = await prisma.pushSubscription.findFirst({ where: { userId, endpoint } });
  if (!subscription) return 'expired';
  await recordAttempt(`test-notification:${userId}`, MAX_TEST_NOTIFICATIONS);
  const result = await sendPush(subscription, {
    title: 'Test notification',
    body: 'Notifications work in this browser.',
    url,
    tag: 'test',
  });
  if (result === 'expired') await removePushSubscription(userId, endpoint);
  return result;
}
