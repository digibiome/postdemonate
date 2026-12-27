import 'server-only';
import { prisma } from '@/libraries/prisma';
import { FeaturedCampaignStatus } from '@/database/resources/enums';
import { totalCampaignPeriod } from '@/services/totals';

export async function getFeaturedOverview() {
  const campaign = await prisma.campaign.findFirst({
    where: {
      featured: {
        some: {
          status: FeaturedCampaignStatus.ACTIVE,
        },
      },
    },
    select: {
      name: true,
      slug: true,
      summary: true,
      target: true,
      launchedAt: true,
    },
  });
  return campaign && { ...campaign, ...(await totalCampaignPeriod(campaign)) };
}

export async function getAllOverviews() {
  const campaigns = await prisma.campaign.findMany({
    select: {
      name: true,
      slug: true,
      summary: true,
      target: true,
      launchedAt: true,
    },
  });
  return await Promise.all(
    campaigns.map(async (campaign) => ({ ...campaign, ...(await totalCampaignPeriod(campaign)) })),
  );
}
export async function getDetails(slug: string) {
  const campaign = await prisma.campaign.findFirst({
    where: {
      slug: slug,
    },
    select: {
      name: true,
      slug: true,
      url: true,
      about: true,
      target: true,
      launchedAt: true,
      endedAt: true,
      charity: {
        select: {
          name: true,
          slug: true,
        },
      },
      partnerships: {
        select: {
          merchant: {
            select: {
              name: true,
              slug: true,
            },
          },
        },
      },
    },
  });
  if (!campaign) return null;
  return { ...campaign, ...(await totalCampaignPeriod(campaign)) };
}
