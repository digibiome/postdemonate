import 'server-only';
import type { Database } from '@/libraries/prisma';
import { prisma } from '@/libraries/prisma';

/** The numbers count up, so a donation is found only for the person who follows it. */
export async function getDonationTag(
  trackingId: number,
  userId: string,
  client: Database = prisma,
) {
  return await client.tracking.findUnique({
    where: { id: trackingId, userId },
    select: { donationTag: true },
  });
}
export async function getFollowingDonations(userId: string, client: Database = prisma) {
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

export async function countFollowedDonations(userId: string) {
  return await prisma.tracking.count({ where: { userId } });
}
