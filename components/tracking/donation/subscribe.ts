type SubscribeResult =
  | { ok: true; subscription: PushSubscriptionJSON }
  | { ok: false; message: string };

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

  if ((await Notification.requestPermission()) !== 'granted') {
    return {
      ok: false,
      message: 'Notifications are blocked. Allow them in your browser settings.',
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
