import 'server-only';
import { prisma } from '@/libraries/prisma';
import { featuredNow, overviewSelect, totalCampaignPeriod, withTotals } from '@/services/totals';

const campaignOverviewSelect = { ...overviewSelect, launchedAt: true } as const;

export async function getFeaturedOverview() {
  const campaign = await prisma.campaign.findFirst({
    where: featuredNow,
    select: campaignOverviewSelect,
  });
  return await withTotals(campaign, totalCampaignPeriod);
}

export async function getAllOverviews() {
  const campaigns = await prisma.campaign.findMany({ select: campaignOverviewSelect });
  return await Promise.all(
    campaigns.map(async (campaign) => ({ ...campaign, ...(await totalCampaignPeriod(campaign)) })),
  );
}

export async function getDetails(slug: string) {
  const campaign = await prisma.campaign.findFirst({
    where: { slug },
    select: {
      name: true,
      slug: true,
      url: true,
      about: true,
      launchedAt: true,
      endedAt: true,
      charity: { select: { name: true, slug: true } },
      partnerships: { select: { merchant: { select: { name: true, slug: true } } } },
    },
  });
  return await withTotals(campaign, totalCampaignPeriod);
}
