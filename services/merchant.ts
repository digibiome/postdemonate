'use server';
import { prisma } from '@/libraries/prisma';
import { FeaturedMerchantStatus } from '@/database/resources/enums';

export async function getFeaturedOverview() {
  return await prisma.merchant.findFirst({
    where: {
      featured: {
        some: {
          status: FeaturedMerchantStatus.ACTIVE,
        },
      },
    },
    select: {
      name: true,
      slug: true,
      summary: true,
      partnerships: {
        select: {
          campaign: {
            select: {
              progress: true,
              count: true,
            },
          },
        },
      },
    },
  });
}

export async function getAllOverviews() {
  return await prisma.merchant.findMany({
    select: {
      name: true,
      slug: true,
      summary: true,
    },
  });
}

export async function getDetails(slug: string) {
  const [merchant, donations] = await Promise.all([
    prisma.merchant.findUnique({
      where: { slug },
      select: {
        name: true,
        slug: true,
        url: true,
        about: true,
        _count: { select: { partnerships: true } },
      },
    }),
    prisma.donation.aggregate({
      where: { partnership: { merchant: { slug } } },
      _count: true,
      _sum: { amount: true },
    }),
  ]);
  if (!merchant) return null;

  const { _count, ...details } = merchant;
  return {
    ...details,
    campaignCount: _count.partnerships,
    donationCount: donations._count,
    donationTotal: donations._sum.amount ?? 0,
  };
}
