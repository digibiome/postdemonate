'use server';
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
export async function getSomeDonations(slug: string, take = 20, skip = 0) {
  return await prisma.donation.findMany({
    where: {
      partnership: {
        campaign: {
          slug: slug,
        },
      },
    },
    skip: skip,
    take: take,
    select: {
      tag: true,
      amount: true,
      createdAt: true,
      status: true,
      partnership: {
        select: {
          service: {
            select: {
              trusteeships: {
                select: {
                  bankAccount: {
                    select: {
                      reconciliationFrequency: true,
                    },
                  },
                },
              },
            },
          },
          merchant: {
            select: {
              slug: true,
              name: true,
              acknowledgementFrequency: true,
              remittanceAdviceFrequency: true,
            },
          },
        },
      },
      point: {
        select: {
          site: {
            select: {
              name: true,
            },
          },
        },
      },
      acknowledgement: {
        select: {
          id: true,
          status: true,
          createdAt: true,
          remittance: {
            select: {
              id: true,
              status: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      },
      // TODO: Restore schedule-specific fields after the legacy settlement schedule model is migrated.
      settlement: {
        select: {
          tag: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          releasedAt: true,
        },
      },
    },
  });
}
