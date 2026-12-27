import { sendNotification } from 'web-push';
import { resolveDeliveryMode, writeToOutbox } from '@/system/delivery';
import { requireSetting } from '@/system/settings';

export type PushTarget = { endpoint: string; p256dh: string; auth: string };
export type PushMessage = { title: string; body: string; url: string; tag: string };

const ONE_DAY_SECONDS = 24 * 60 * 60;

/** Sends one notification. `expired` means the browser dropped the subscription for good. */
export async function sendPush(
  { endpoint, p256dh, auth }: PushTarget,
  message: PushMessage,
): Promise<'sent' | 'expired'> {
  if (resolveDeliveryMode('PUSH') === 'local') {
    await writeToOutbox('PUSH', { endpoint, ...message });
    return 'sent';
  }

  try {
    await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(message), {
      vapidDetails: {
        subject: requireSetting('VAPID_SUBJECT'),
        publicKey: requireSetting('VAPID_PUBLIC_KEY'),
        privateKey: requireSetting('VAPID_PRIVATE_KEY'),
      },
      TTL: ONE_DAY_SECONDS,
      timeout: 10_000,
    });
    return 'sent';
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return 'expired';
    throw error;
  }
}
