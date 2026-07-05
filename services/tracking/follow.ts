import { TrackingErrorCode } from '@/domain/errors/tracking';
import { DomainError } from '@/domain/errors';
import {
  getTrackingStatus,
  verifyDonationForTrackingWithClient,
  verifyTrackerWithClient,
} from '@/domain/verification/tracking';
import { createTrackingWithClient, deleteTrackingWithClient } from '@/repositories/tracking';
import { sendFollowingNotification } from '@/services/notification/messaging';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { prisma } from '@/libraries/prisma';
import { whatsappNotificationsEnabledWithClient } from '@/services/account/tracker/notification';

type FollowDonationInput = {
  userId: string;
  donationTag: string;
  timezone: string;
  notify?: boolean;
};

export async function followDonationWithClient(
  client: TransactionClient,
  { userId, donationTag, timezone, notify = true }: FollowDonationInput,
) {
  const tracker = await verifyTrackerWithClient(client, userId);
  if (tracker.isAnonymous || !tracker.phoneNumberVerified || !tracker.phoneNumber) {
    throw new DomainError(TrackingErrorCode.PHONE_MISSING);
  }
  const donation = await verifyDonationForTrackingWithClient(client, donationTag);
  const existing = await client.tracking.findUnique({
    where: { tracker: { userId: tracker.id, donationTag: donation.details.tag } },
    select: { id: true },
  });

  const tracking = await createTrackingWithClient(client, {
    userId: tracker.id,
    donationTag: donation.details.tag,
    status: getTrackingStatus(donation.details.status),
    timezone,
  });
  if (
    notify &&
    !existing &&
    (await whatsappNotificationsEnabledWithClient(client, tracker.id, donation.serviceId))
  ) {
    await sendFollowingNotification(tracker.phoneNumber, donation);
  }

  return tracking;
}

export async function followDonation(input: FollowDonationInput) {
  return await followDonationWithClient(prisma, input);
}

export async function unfollowDonationWithClient(
  client: TransactionClient,
  { userId, donationTag }: Pick<FollowDonationInput, 'userId' | 'donationTag'>,
) {
  const tracker = await verifyTrackerWithClient(client, userId);
  const donation = await verifyDonationForTrackingWithClient(client, donationTag);
  return await deleteTrackingWithClient(client, {
    userId: tracker.id,
    donationTag: donation.details.tag,
  });
}

export async function unfollowDonation(input: Pick<FollowDonationInput, 'userId' | 'donationTag'>) {
  return await unfollowDonationWithClient(prisma, input);
}
