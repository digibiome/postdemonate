'use server';
import type { ActionResult } from '@/actions/result';
import { parseBrowserName } from '@/domain/browser';
import { DomainError } from '@/domain/errors';
import { ensureSession } from '@/services/account/session/server';
import {
  namePushSubscription,
  receivesNotifications,
  removePushSubscription,
  sendTestNotification,
} from '@/services/account/tracker/notification';
import { revalidatePath } from 'next/cache';
import { log } from '@/system/telemetry';

export async function handleBrowserCheck(endpoint: string, name: string) {
  const { user } = await ensureSession();
  const browser = parseBrowserName(name);
  if (browser) await namePushSubscription(user.id, String(endpoint), browser);
  return await receivesNotifications(user.id, String(endpoint));
}

export async function handleBrowserRemoval(endpoint: string) {
  const { user } = await ensureSession();
  await removePushSubscription(user.id, String(endpoint));
  revalidatePath('/profile');
}

/** Sends a test to this browser. The data is false when its subscription turned out to be gone. */
export async function handleTestNotification(
  endpoint: string,
  donationTag: string,
): Promise<ActionResult<boolean>> {
  const { user } = await ensureSession();
  try {
    const url = `/donations/${encodeURIComponent(String(donationTag))}`;
    const result = await sendTestNotification(user.id, String(endpoint), url);
    return result === 'sent'
      ? { ok: true, data: true, message: 'Test sent. It should appear in a few seconds.' }
      : { ok: true, data: false, message: 'Notifications had stopped here. Turn them on again.' };
  } catch (error) {
    if (error instanceof DomainError) {
      return {
        ok: false,
        errorCode: error.code,
        message: 'That’s enough tests for now. Try again in 15 minutes.',
      };
    }
    log.error('Failed to send a test notification', error);
    return {
      ok: false,
      errorCode: 'TEST_NOTIFICATION_FAILED',
      message: 'The test could not be sent. Try again.',
    };
  }
}
