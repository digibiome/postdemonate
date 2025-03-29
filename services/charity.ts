'use server';
import { prisma } from '@/libraries/globals';
import { getFutureMatches } from '@datasert/cronjs-matcher';
import { FeaturedCharityStatus } from '@prisma/client';
import { revalidatePath } from 'next/cache';

export async function getFeaturedOverview() {
  revalidatePath('/charities', 'page');
  return await prisma.charity.findFirst({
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
  revalidatePath('/charities/[charity]', 'page');
  const campaign = await prisma.campaign.findFirstOrThrow({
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
  return {
    campaignName: campaign.name,
    campaignSlug: campaign.slug,
    campaignUrl: campaign.url,
    campaignAbout: campaign.about,
    campaignProgress: campaign.progress,
    campaignTarget: campaign.target,
    campaignCount: campaign.count,
    campaignStart: campaign.launchedAt,
    campaignEnd: campaign.endedAt,
    charityName: campaign.charity.name,
    charitySlug: campaign.charity.slug,
    merchants: campaign.partnerships.flatMap(({ merchant: { name, slug } }) => ({ name, slug })),
  };
}
export async function getSomeDonations(slug: string, take = 20, skip = 0) {
  revalidatePath('/charities/[charity]', 'page');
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