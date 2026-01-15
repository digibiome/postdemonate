'use server';
import { prisma } from '@/libraries/prisma';

export async function getDonationTag(trackingId: number) {
  return await prisma.tracking.findUnique({
    where: { id: trackingId },
    select: { donationTag: true },
  });
}
export async function getFollowingDonations(userId: string) {
  return await prisma.donation.findMany({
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
