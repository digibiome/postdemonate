import { browserName } from '@/domain/browser';
import {
  handleBrowserCheck,
  handleBrowserRemoval,
  handleTestNotification,
} from '@/services/tracking/actions/notifications';

type SubscribeResult =
  | { ok: true; subscription: PushSubscriptionJSON }
  | { ok: false; blocked?: boolean; message: string };

/** `blocked` means the browser refuses notifications until its owner changes a setting. */
export type NotificationState = 'on' | 'off' | 'blocked';

export const thisBrowserName = () => browserName(navigator.userAgent, navigator.maxTouchPoints);

function decodeKey(key: string) {
  const base64 = key.replaceAll('-', '+').replaceAll('_', '/');
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}

/** Asks for permission and subscribes this browser to notifications. */
export async function subscribeBrowser(vapidPublicKey?: string): Promise<SubscribeResult> {
  if (
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    !('Notification' in window)
  ) {
    const apple = /iPhone|iPad/.test(navigator.userAgent);
    return {
      ok: false,
      message: apple
        ? 'To get notifications here, add this site to your Home Screen and open it from there.'
        : 'This browser does not support notifications.',
    };
  }
  if (!vapidPublicKey) return { ok: false, message: 'Notifications are not available right now.' };

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {
      ok: false,
      blocked: permission === 'denied',
      message: 'Choose Allow when your browser asks about notifications.',
    };
  }
  try {
    await navigator.serviceWorker.register('/sw.js');
    const { pushManager } = await navigator.serviceWorker.ready;
    const subscription =
      (await pushManager.getSubscription()) ??
      (await pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeKey(vapidPublicKey),
      }));
    return { ok: true, subscription: subscription.toJSON() };
  } catch (error) {
    console.error('Failed to subscribe to notifications', error);
    return { ok: false, message: 'Notifications could not be turned on. Try again.' };
  }
}

export async function currentSubscription() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

/** What the signed-in visitor gets in this browser, whatever their other browsers get. */
export async function readNotificationState(): Promise<NotificationState> {
  if ('Notification' in window && Notification.permission === 'denied') return 'blocked';
  const subscription = await currentSubscription();
  if (!subscription || Notification.permission !== 'granted') return 'off';
  return (await handleBrowserCheck(subscription.endpoint, thisBrowserName())) ? 'on' : 'off';
}

/** For any other browser. Keep the steps below no longer than this, which reserves their room. */
export const LONGEST_UNBLOCK_STEPS =
  'Click the icon beside the web address, allow notifications for this site, and reload.';

/** Where to allow notifications again, since a page cannot ask twice once it is blocked. */
export function unblockSteps() {
  const name = thisBrowserName();
  if (/on (iPhone|iPad)$/.test(name))
    return 'Open Settings, then Notifications, and allow this app.';
  if (name === 'Safari on Mac') {
    return 'In Safari, open Settings, Websites, Notifications, and allow this site.';
  }
  return LONGEST_UNBLOCK_STEPS;
}

/** Sends a test notification to this browser. */
export async function testBrowser(donationTag: string) {
  const subscription = await currentSubscription();
  return await handleTestNotification(subscription?.endpoint ?? '', donationTag);
}

/** Stops notifications in this browser. The visitor's other browsers keep theirs. */
export async function removeBrowser() {
  const subscription = await currentSubscription();
  if (subscription) await handleBrowserRemoval(subscription.endpoint);
}
