'use server';
import { prisma } from '@/libraries/globals';
import { FeaturedCampaignStatus } from '@prisma/client';

export async function getFeaturedOverview() {
  return await prisma.campaign.findFirst({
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
      progress: true,
      target: true,
    },
  });
}

export async function getAllOverviews() {
  return await prisma.campaign.findMany({
    select: {
      name: true,
      slug: true,
      summary: true,
      progress: true,
      target: true,
    },
  });
}
export async function getDetails(slug: string) {
  return await prisma.campaign.findFirstOrThrow({
    where: {
      slug: slug,
    },
    select: {
      name: true,
      slug: true,
      url: true,
      about: true,
      progress: true,
      target: true,
      count: true,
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
      timestamp: true,
      status: true,
      partnership: {
        select: {
          service: {
            select: {
              trusteeships: {
                select: {
                  bankAccount: {
                    select: {
                      remittanceReconciliationFrequency: true,
                      settlementReconciliationFrequency: true,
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
      settlementSchedule: {
        select: {
          id: true,
          status: true,
          createdAt: true,
          settlement: {
            select: {
              id: true,
              status: true,
            },
          },
        },
      },
    },
  });
}
