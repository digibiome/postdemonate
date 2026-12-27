import 'server-only';
import type { Database } from '@/libraries/prisma';
import { prisma } from '@/libraries/prisma';

export async function getDonationTag(trackingId: number) {
  return await prisma.tracking.findUnique({
    where: { id: trackingId },
    select: { donationTag: true },
  });
}
export async function getFollowingDonationsWithClient(client: Database, userId: string) {
  return await client.donation.findMany({
    where: { tracking: { some: { userId } } },
    // take: 10,
    orderBy: {
      createdAt: 'desc',
    },
    select: {
      tag: true,
    },
  });
}

export async function getFollowingDonations(userId: string) {
  return await getFollowingDonationsWithClient(prisma, userId);
}
