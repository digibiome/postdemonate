import 'server-only';
import { prisma } from '@/libraries/prisma';
import { featuredNow, overviewSelect, totalDonations, withTotals } from '@/services/totals';

const readTotals = ({ slug }: { slug: string | null }) => totalDonations({ merchant: { slug } });

export async function getFeaturedOverview() {
  const merchant = await prisma.merchant.findFirst({ where: featuredNow, select: overviewSelect });
  return await withTotals(merchant, readTotals);
}

export async function getAllOverviews() {
  return await prisma.merchant.findMany({ select: overviewSelect });
}

export async function getDetails(slug: string) {
  const merchant = await prisma.merchant.findUnique({
    where: { slug },
    select: {
      name: true,
      slug: true,
      url: true,
      about: true,
      _count: { select: { partnerships: true } },
    },
  });
  if (!merchant) return null;
  const { _count, ...details } = merchant;
  return await withTotals({ ...details, campaignCount: _count.partnerships }, readTotals);
}
