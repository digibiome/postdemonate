'use server';
import { prisma } from '@/libraries/prisma';
import { FeaturedMerchantStatus } from '@/database/resources/enums';

export async function getFeaturedOverview() {
  return await prisma.merchant.findFirst({
    where: {
      featured: {
        some: {
          status: FeaturedMerchantStatus.ACTIVE,
        },
      },
    },
    select: {
      name: true,
      slug: true,
      summary: true,
      partnerships: {
        select: {
          campaign: {
            select: {
              progress: true,
              count: true,
            },
          },
        },
      },
    },
  });
}

export async function getAllOverviews() {
  return await prisma.merchant.findMany({
    select: {
      name: true,
      slug: true,
      summary: true,
    },
  });
}

export async function getDetails(slug: string) {
  return await prisma.merchant.findFirst({
    where: {
      slug: slug,
    },
    select: {
      name: true,
      slug: true,
      url: true,
      about: true,
      partnerships: {
        select: {
          donations: {
            select: {
              id: true,
              amount: true,
            },
          },
        },
      },
    },
  });
}
