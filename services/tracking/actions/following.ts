'use server';
import { mapFollowError } from '@/domain/errors/tracking';
import type { ActionResult } from '@/domain/types';
import { withDomainResult } from '@/domain/utilities';
import {
  getTrackingStatus,
  verifyDonationForTracking,
  verifyTracker,
} from '@/domain/verification/tracking';
import { createTracking } from '@/repositories/tracking';
import { sendFollowingNotification } from '@/services/notification/messaging';
import { revalidatePath } from 'next/cache';

export async function handleFollow(
  _prevState: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  return withDomainResult(follow, mapFollowError)(_prevState, formData);
}
async function follow(
  _prevState: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  // collect fields
  const userId = String(formData.get('userId') ?? '');
  const donationTag = String(formData.get('donationTag') ?? '');
  const timezone = String(formData.get('timezone') ?? 'Asia/Kuala_Lumpur');
  // verify user and donation
  const tracker = await verifyTracker(userId);
  const donation = await verifyDonationForTracking(donationTag);
  
  await createTracking({
    userId: tracker.id,
    donationTag: donation.details.tag,
    status: getTrackingStatus(donation.details.status),
    timezone,
  });
  revalidatePath('/donations');
  await sendFollowingNotification(tracker.phoneNumber, donation);
  return { ok: true, data: undefined, message: 'Followed successfully' };
}
