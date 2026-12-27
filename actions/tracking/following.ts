'use server';
import { parseBrowserName } from '@/domain/browser';
import { DomainError } from '@/domain/errors';
import { mapFollowError, mapUnfollowError } from '@/domain/errors/tracking';
import type { ActionResult } from '@/domain/types';
import { parsePushSubscription } from '@/domain/push';
import { parseTimezone } from '@/domain/timezone';
import { followDonation, unfollowDonation } from '@/services/tracking/follow';
import { savePushSubscription } from '@/services/account/tracker/notification';
import { ensureSession } from '@/services/account/session/server';
import { revalidatePath } from 'next/cache';

/** Turns on notifications in this browser and follows the donation. No account is needed. */
export async function handleNotifyMe(
  _prevState: ActionResult<boolean> | undefined,
  formData: FormData,
): Promise<ActionResult<boolean>> {
  const subscription = parsePushSubscription(formData.get('subscription'));
  if (!subscription) {
    return {
      ok: false,
      errorCode: 'PUSH_SUBSCRIPTION_INVALID',
      message: 'This browser’s notification service is not supported.',
    };
  }
  const { user } = await ensureSession();
  await savePushSubscription(user.id, {
    ...subscription,
    browser: parseBrowserName(formData.get('browser')),
  });
  return await setFollowing(user.id, formData, true);
}

export async function handleFollowingToggle(
  _prevState: ActionResult<boolean> | undefined,
  formData: FormData,
): Promise<ActionResult<boolean>> {
  const { user } = await ensureSession();
  return await setFollowing(user.id, formData, formData.get('following') === 'true');
}

/**
 * Takes the user instead of looking it up: on a first visit every lookup in the same
 * request creates another anonymous user, which would split the list from the notifications.
 */
async function setFollowing(
  userId: string,
  formData: FormData,
  following: boolean,
): Promise<ActionResult<boolean>> {
  const donationTag = String(formData.get('donationTag') ?? '');
  const timezone = parseTimezone(formData.get('timezone'));

  try {
    if (following) {
      await followDonation({ userId, donationTag, timezone });
    } else {
      await unfollowDonation({ userId, donationTag });
    }
  } catch (error) {
    if (!(error instanceof DomainError)) throw error;
    const mapped = following ? mapFollowError(error) : mapUnfollowError(error);
    if (mapped.ok) throw new Error('Tracking error mapper returned success.');
    return mapped;
  }

  revalidatePath('/donations');
  revalidatePath(`/donations/${donationTag}`);
  return {
    ok: true,
    data: following,
    message: following ? 'Followed successfully' : 'Unfollowed successfully',
  };
}
