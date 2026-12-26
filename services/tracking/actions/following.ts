'use server';
import { DomainError } from '@/domain/errors';
import { mapFollowError, mapUnfollowError } from '@/domain/errors/tracking';
import type { ActionResult } from '@/domain/types';
import { parsePushSubscription } from '@/domain/push';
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
  await savePushSubscription(user.id, subscription);
  formData.set('following', 'true');
  return await handleFollowingToggle(undefined, formData);
}

export async function handleFollowingToggle(
  _prevState: ActionResult<boolean> | undefined,
  formData: FormData,
): Promise<ActionResult<boolean>> {
  const following = formData.get('following') === 'true';
  const donationTag = String(formData.get('donationTag') ?? '');
  const timezone = String(formData.get('timezone') ?? 'Asia/Kuala_Lumpur');
  const { user } = await ensureSession();

  try {
    if (following) {
      await followDonation({ userId: user.id, donationTag, timezone });
    } else {
      await unfollowDonation({ userId: user.id, donationTag });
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
