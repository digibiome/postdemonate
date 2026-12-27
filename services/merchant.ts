import 'server-only';
import { prisma } from '@/libraries/prisma';
import { FeaturedMerchantStatus } from '@/database/resources/enums';
import { totalDonations } from '@/services/totals';

export async function getFeaturedOverview() {
  const merchant = await prisma.merchant.findFirst({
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
    },
  });
  if (!merchant) return null;
  const { slug } = merchant;
  return { ...merchant, ...(await totalDonations({ merchant: { slug } })) };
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
  const [merchant, totals] = await Promise.all([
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
    totalDonations({ merchant: { slug } }),
  ]);
  if (!merchant) return null;

  const { _count, ...details } = merchant;
  return {
    ...details,
    campaignCount: _count.partnerships,
    ...totals,
  };
}
