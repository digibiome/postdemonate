'use server';
import { DomainError } from '@/domain/errors';
import { mapUnfollowError, TrackingErrorCode } from '@/domain/errors/tracking';
import type { ActionResult } from '@/domain/types';
import { withDomainResult } from '@/domain/utilities';
import { verifyDonationForTracking, verifyTracker } from '@/domain/verification/tracking';
import { deleteTracking } from '@/repositories/tracking';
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
  // collect fields
  const userId = String(formData.get('userId') ?? '');
  const donationTag = String(formData.get('donationTag') ?? '');
  // verify user and donation
  const tracker = await verifyTracker(userId);
  const donation = await verifyDonationForTracking(donationTag);

  try {
    await deleteTracking({ userId: tracker.id, donationTag: donation.details.tag });
  } catch (err) {
    if (isPrismaNotFound(err)) throw new DomainError(TrackingErrorCode.TRACKING_NOT_FOUND);
    throw err; // system / infra error
  }
  revalidatePath('/donations');
  return { ok: true, data: undefined, message: 'Unfollowed successfully' };
}
