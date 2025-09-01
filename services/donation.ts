'use server';
import { prisma } from '@/libraries/globals';
import { open } from './acknowledgment';
import { verify } from './partnership';
import { formatAmount, formatTimestamp, getReleasedBy, getRemitBy } from '@/libraries/utilities';
import { Currency } from '@prisma/client';

export type DonationDTO = {
  partnershipId: number;
  pointId: number;
  currency?: Currency;
  amount: number;
  timezone?: string;
  timestamp?: Date;
};
export async function add({
  partnershipId,
  pointId,
  currency = Currency.MYR,
  amount,
  timezone = 'Asia/Kuala_lumpur',
  timestamp = new Date(),
}: DonationDTO) {
  // verify partnership and merchant through point
  // separate version and tags for donation tag
  const point = await verify(partnershipId, pointId);

  // extract tags
  const serviceTag = point.site.merchant.partnerships[0].service.tag;
  const serviceTagVersion = point.site.merchant.partnerships[0].service.tagVersion;
  const merchantTag = point.site.merchant.tag;
  const campaignTag = point.site.merchant.partnerships[0].campaign.tag;
  const charityTag = point.site.merchant.partnerships[0].campaign.charity.tag;

  // create donation tag
  const tag = [
    serviceTag,
    charityTag,
    campaignTag,
    merchantTag,
    point.site.tag,
    point.tag,
    currency,
    formatAmount(amount),
    formatTimestamp(timestamp, timezone),
    `V${serviceTagVersion}`,
  ].join('-');

  // get current ack
  const { tag: acknowledgementTag } = await open({
    partnershipId,
    serviceTag,
    serviceTagVersion,
    merchantTag,
    campaignTag,
    charityTag,
  });

  const dueRemit = getRemitBy(timestamp);
  const dueRelease = getReleasedBy(timestamp);

  // record donation
  await prisma.donation.create({
    data: {
      partnershipId,
      pointId,
      amount,
      timestamp,
      tag,
      acknowledgementTag,
      dueRelease,
      dueRemit,
    },
  });

  // return donation tag
  return tag;
}

// for tracking
export type Donation = Awaited<ReturnType<typeof read>>;
export async function read(tagQuery: string) {
  return await prisma.donation.findUniqueOrThrow({
    where: {
      tag: tagQuery,
    },
    select: {
      tag: true,
      currency: true,
      amount: true,
      timestamp: true,
      dueRemit: true,
      dueRelease: true,
      status: true,
      point: {
        select: {
          site: {
            select: {
              name: true,
            },
          },
        },
      },
      partnership: {
        select: {
          message: true,
          url: true,
          cta: true,
          merchant: {
            select: {
              name: true,
              slug: true,
              summary: true,
              about: true,
              url: true,
              remittanceAdviceFrequency: true,
            },
          },
          campaign: {
            select: {
              name: true,
              summary: true,
              about: true,
              message: true,
              url: true,
              cta: true,
              slug: true,
              charity: {
                select: {
                  name: true,
                  summary: true,
                  about: true,
                  url: true,
                  slug: true,
                },
              },
            },
          },
          service: {
            select: {
              trusteeships: {
                select: {
                  bankAccount: {
                    select: {
                      remittanceReconciliationFrequency: true,
                      settlementScheduleFrequency: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      acknowledgement: {
        select: {
          tag: true,
          status: true,
          dueClose: true,
          createdAt: true,
          updatedAt: true,
          closedAt: true,
          remittance: {
            select: {
              tag: true,
              status: true,
              dueBy: true,
              createdAt: true,
              updatedAt: true,
              receivedAt: true,
              remittanceRecords: {
                select: {
                  tag: true,
                  timestamp: true,
                },
              },
              remittanceSupplementaries: {
                select: {
                  tag: true,
                  createdAt: true,
                  balance: true,
                },
              },
            },
          },
        },
      },
      settlementSchedule: {
        select: {
          tag: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          releasedAt: true,
          settlementRecords: {
            select: {
              tag: true,
              timestamp: true,
            },
          },
        },
      },
    },
  });
}
