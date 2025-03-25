'use server';
import { prisma } from '@/libraries/globals';
import { getFutureMatches } from '@datasert/cronjs-matcher';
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
      charity: {
        select: {
          name: true,
          slug: true,
        },
      },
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
      featured: {
        where: {
          status: FeaturedCampaignStatus.ACTIVE,
        },
        select: {
          status: true,
          campaign: {
            select: {
              charity: {
                select: {
                  name: true,
                  slug: true,
                },
              },
            },
          },
        },
      },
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
  const donations = await prisma.donation.findMany({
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
          timestamp: true,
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
  return donations.map(
    ({
      tag,
      amount,
      status,
      timestamp,
      partnership: {
        merchant,
        service: { trusteeships },
      },
      point: { site },
      acknowledgement,
      settlementSchedule,
    }) => ({
      tag,
      amount,
      status,
      timestamp: timestamp.toISOString(),
      merchantSlug: merchant.slug,
      merchantName: merchant.name,
      siteName: site.name,
      acknowledgementId: acknowledgement?.id,
      acknowledgementStatus: acknowledgement?.status,
      acknowledgementTimestamp: acknowledgement?.timestamp.toISOString(),
      acknowledgementNextDue: getFutureMatches(merchant.acknowledgementFrequency || '0 * * * *', {
        startAt: timestamp.toISOString(),
        matchCount: 1,
      })[0],
      remittanceAdviceDueNotifyAt: getFutureMatches(
        merchant.remittanceAdviceFrequency || '0 11 * * *',
        {
          startAt: timestamp.toISOString(),
          matchCount: 1,
        },
      )[0],
      remittanceId: acknowledgement?.remittance?.id,
      remittanceStatus: acknowledgement?.remittance?.status,
      remittanceAdviceTimestamp: acknowledgement?.remittance?.createdAt.toISOString(),
      remittanceLastUpdated: acknowledgement?.remittance?.updatedAt.toISOString(),
      remittanceDueAt: getFutureMatches(
        trusteeships[0].bankAccount?.remittanceReconciliationFrequency || '0 0,12 * * *',
        {
          startAt: timestamp.toISOString(),
          matchCount: 1,
        },
      )[0],
      settlementScheduleId: settlementSchedule?.id,
      settlementScheduleStatus: settlementSchedule?.status,
      settlementId: settlementSchedule?.settlement.id,
      settlementStatus: settlementSchedule?.settlement.status,
      settlementDueAt: getFutureMatches(
        trusteeships[0].bankAccount?.settlementReconciliationFrequency || '0 3 * * *',
        {
          startAt: timestamp.toISOString(),
          matchCount: 1,
        },
      )[0],
    }),
  );
}
