import { statusRules } from '@/domain/donation-status';
import { verifyDonationForTracking, verifyTracker } from '@/services/tracking/verification';
import { createTracking, deleteTracking } from '@/repositories/tracking';
import type { Database } from '@/libraries/prisma';
import { prisma } from '@/libraries/prisma';

type FollowDonationInput = {
  userId: string;
  donationTag: string;
  timezone: string;
};

export async function followDonation(
  { userId, donationTag, timezone }: FollowDonationInput,
  client: Database = prisma,
) {
  const tracker = await verifyTracker(client, userId);
  const donation = await verifyDonationForTracking(client, donationTag);
  return await createTracking(client, {
    userId: tracker.id,
    donationTag: donation.details.tag,
    status: statusRules(donation.details.status).tracking,
    timezone,
  });
}

export async function unfollowDonation(
  { userId, donationTag }: Pick<FollowDonationInput, 'userId' | 'donationTag'>,
  client: Database = prisma,
) {
  const tracker = await verifyTracker(client, userId);
  const donation = await verifyDonationForTracking(client, donationTag);
  return await deleteTracking(client, {
    userId: tracker.id,
    donationTag: donation.details.tag,
  });
}
