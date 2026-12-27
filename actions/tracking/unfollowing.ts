'use server';
import { DomainError } from '@/domain/errors';
import { mapUnfollowError, TrackingErrorCode } from '@/domain/errors/tracking';
import type { ActionResult } from '@/domain/types';
import { withDomainResult } from '@/domain/utilities';
import { unfollowDonation } from '@/services/tracking/follow';
import { ensureSession } from '@/services/account/session/server';
import { isPrismaNotFound } from '@/system/guards/prisma';
import { revalidatePath } from 'next/cache';

export async function handleUnfollow(
  prevState: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  return withDomainResult(unfollow, mapUnfollowError)(prevState, formData);
}
async function unfollow(
  _prevState: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  const donationTag = String(formData.get('donationTag') ?? '');
  const { user } = await ensureSession();

  try {
    await unfollowDonation({ userId: user.id, donationTag });
  } catch (err) {
    if (isPrismaNotFound(err)) throw new DomainError(TrackingErrorCode.TRACKING_NOT_FOUND);
    throw err; // system / infra error
  }
  revalidatePath('/donations');
  revalidatePath(`/donations/${donationTag}`);
  return { ok: true, data: undefined, message: 'Unfollowed successfully' };
}
