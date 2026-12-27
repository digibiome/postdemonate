import 'server-only';
import { prisma } from '@/libraries/prisma';
import { FeaturedCharityStatus } from '@/database/resources/enums';
import { totalDonations } from '@/services/totals';

export async function getFeaturedOverview() {
  const charity = await prisma.charity.findFirst({
    where: {
      featured: {
        some: {
          status: FeaturedCharityStatus.ACTIVE,
        },
      },
    },
    select: {
      name: true,
      slug: true,
      summary: true,
    },
  });
  if (!charity) return null;
  const { slug } = charity;
  return { ...charity, ...(await totalDonations({ campaign: { charity: { slug } } })) };
}

export async function getAllOverviews() {
  return await prisma.charity.findMany({
    select: {
      name: true,
      slug: true,
      summary: true,
    },
  });
}
export async function getDetails(slug: string) {
  const [charity, totals] = await Promise.all([
    prisma.charity.findUnique({
      where: { slug },
      select: {
        name: true,
        slug: true,
        url: true,
        about: true,
        _count: { select: { campaigns: true } },
      },
    }),
    totalDonations({ campaign: { charity: { slug } } }),
  ]);
  if (!charity) return null;

  const { _count, ...details } = charity;
  return {
    ...details,
    campaignCount: _count.campaigns,
    ...totals,
  };
}
