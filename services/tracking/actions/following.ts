'use server';
import { DomainError } from '@/domain/errors';
import { mapFollowError, mapUnfollowError } from '@/domain/errors/tracking';
import type { ActionResult } from '@/domain/types';
import { withDomainResult } from '@/domain/utilities';
import { followDonation, unfollowDonation } from '@/services/tracking/follow';
import { ensureSession } from '@/services/account/session/server';
import { revalidatePath } from 'next/cache';

export async function handleFollow(
  _prevState: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  return withDomainResult(follow, mapFollowError)(_prevState, formData);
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
async function follow(
  _prevState: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  const donationTag = String(formData.get('donationTag') ?? '');
  const timezone = String(formData.get('timezone') ?? 'Asia/Kuala_Lumpur');
  const { user } = await ensureSession();

  await followDonation({ userId: user.id, donationTag, timezone });
  revalidatePath('/donations');
  revalidatePath(`/donations/${donationTag}`);
  return { ok: true, data: undefined, message: 'Followed successfully' };
}
