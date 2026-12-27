'use server';
import type { ActionResult } from '@/actions/result';
import { describeUnfollowRefusal } from '@/actions/tracking/errors';
import { DomainError } from '@/domain/errors';
import { TrackingErrorCode } from '@/domain/errors/tracking';
import { ensureSession } from '@/services/account/session/server';
import { unfollowDonation } from '@/services/tracking/follow';
import { isPrismaNotFound } from '@/system/guards/prisma';
import { revalidatePath } from 'next/cache';

export async function handleUnfollow(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const donationTag = String(formData.get('donationTag') ?? '');
  const { user } = await ensureSession();

  try {
    await unfollowDonation({ userId: user.id, donationTag });
  } catch (error) {
    return describeUnfollowRefusal(
      isPrismaNotFound(error) ? new DomainError(TrackingErrorCode.TRACKING_NOT_FOUND) : error,
    );
  }
  revalidatePath('/donations');
  revalidatePath(`/donations/${donationTag}`);
  return { ok: true, data: null, message: 'Unfollowed successfully' };
}
