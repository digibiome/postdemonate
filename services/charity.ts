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
