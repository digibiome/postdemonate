import { statusRules } from '@/domain/donation-status';
import {
  verifyDonationForTrackingWithClient,
  verifyTrackerWithClient,
} from '@/domain/verification/tracking';
import { createTrackingWithClient, deleteTrackingWithClient } from '@/repositories/tracking';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { prisma } from '@/libraries/prisma';

type FollowDonationInput = {
  userId: string;
  donationTag: string;
  timezone: string;
};

export async function followDonationWithClient(
  client: TransactionClient,
  { userId, donationTag, timezone }: FollowDonationInput,
) {
  const tracker = await verifyTrackerWithClient(client, userId);
  const donation = await verifyDonationForTrackingWithClient(client, donationTag);
  return await createTrackingWithClient(client, {
    userId: tracker.id,
    donationTag: donation.details.tag,
    status: statusRules(donation.details.status).tracking,
    timezone,
  });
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
