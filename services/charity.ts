import 'server-only';
import { prisma } from '@/libraries/prisma';
import { featuredNow, overviewSelect, totalDonations, withTotals } from '@/services/totals';

const readTotals = ({ slug }: { slug: string | null }) =>
  totalDonations({ campaign: { charity: { slug } } });

export async function getFeaturedOverview() {
  const charity = await prisma.charity.findFirst({ where: featuredNow, select: overviewSelect });
  return await withTotals(charity, readTotals);
}

export async function getAllOverviews() {
  return await prisma.charity.findMany({ select: overviewSelect });
}

export async function getDetails(slug: string) {
  const charity = await prisma.charity.findUnique({
    where: { slug },
    select: {
      name: true,
      slug: true,
      url: true,
      about: true,
      _count: { select: { campaigns: true } },
    },
  });
  if (!charity) return null;
  const { _count, ...details } = charity;
  return await withTotals({ ...details, campaignCount: _count.campaigns }, readTotals);
}
