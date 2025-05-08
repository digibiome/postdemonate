'use server';
import { prisma } from '@/libraries/globals';
import { open } from './acknowledgment';
import { formatAmount, formatTimestamp, taggify } from '@/libraries/utilities';
import { AcknowledgementStatus, DonationStatus } from '@prisma/client';
import { getFutureMatches } from '@datasert/cronjs-matcher';

export async function add(donation: {
  partnershipId: number;
  pointId: number;
  amount: number;
  timezone: string;
  timestamp: Date;
}) {
  const { timezone, ...details } = donation;
  const partnership = await verify(details.partnershipId, details.pointId);
  const tag = taggify({
    ...partnership,
    amount: formatAmount(details.amount),
    timestamp: formatTimestamp(details.timestamp, timezone),
  });
  const acknowledgement = await open(details.partnershipId);
  await prisma.donation.create({
    data: {
      ...details,
      tag: tag,
      acknowledgementId: acknowledgement.id,
    },
  });
  return tag;
}
export async function groupByAcknowledgement(partnershipId: number) {
  return await prisma.donation.groupBy({
    by: ['acknowledgementId'],
    where: {
      partnershipId: partnershipId,
      acknowledgement: {
        status: AcknowledgementStatus.OPEN,
      },
    },
    _sum: {
      amount: true,
    },
    _count: true,
  });
}
export async function totalRemitted() {
  return await prisma.donation.groupBy({
    by: ['partnershipId'],
    where: {
      status: DonationStatus.REMITTED,
    },
    _sum: {
      amount: true,
    },
    _count: true,
  });
}
export async function read(tagQuery: string) {
  const {
    id,
    amount,
    timestamp,
    tag,
    status,
    partnership,
    point,
    acknowledgement,
    settlementSchedule,
  } = await prisma.donation.findUniqueOrThrow({
    where: {
      tag: tagQuery,
    },
    select: {
      id: true,
      amount: true,
      timestamp: true,
      tag: true,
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
              acknowledgementFrequency: true,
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
                      settlementReconciliationFrequency: true,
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
          id: true,
          status: true,
          timestamp: true,
          remittance: {
            select: {
              id: true,
              status: true,
              createdAt: true,
              dueBy: true,
              remittanceRecords: {
                select: {
                  id: true,
                  timestamp: true,
                },
              },
            },
          },
        },
      },
      settlementSchedule: {
        select: {
          id: true,
          status: true,
          createdAt: true,
          settlementRecords: {
            select: {
              id: true,
              timestamp: true,
            },
          },
        },
      },
    },
  });
  const timestamped = timestamp.toISOString();
  return {
    id,
    amount,
    timestamp: timestamped,
    tag,
    status,
    siteName: point.site.name,
    partnershipMessage: partnership.message,
    partnershipMessageUrl: partnership.url,
    partnershipCta: partnership.cta,
    merchantName: partnership.merchant.name,
    merchantSummary: partnership.merchant.summary,
    merchantAbout: partnership.merchant.about,
    merchantSlug: partnership.merchant.slug,
    merchantUrl: partnership.merchant.url,
    acknowledgmentNextDue: getFutureMatches(
      partnership.merchant.acknowledgementFrequency || '0 * * * *',
      {
        startAt: timestamped,
        matchCount: 1,
      },
    )[0],
    remittanceAdviceDueNotifyAt: getFutureMatches(
      partnership.merchant.remittanceAdviceFrequency || '0 11 * * *',
      {
        startAt: timestamped,
        matchCount: 1,
      },
    )[0],
    campaignName: partnership.campaign.name,
    campaignSummary: partnership.campaign.summary,
    campaignAbout: partnership.campaign.summary,
    campaignMessage: partnership.campaign.message,
    campaignUrl: partnership.campaign.url,
    campaignCta: partnership.campaign.cta,
    campaignSlug: partnership.campaign.slug,
    charityName: partnership.campaign.charity.name,
    charitySummary: partnership.campaign.charity.summary,
    charityAbout: partnership.campaign.charity.about,
    charityUrl: partnership.campaign.charity.url,
    charitySlug: partnership.campaign.charity.slug,
    remittanceNextDueAt: getFutureMatches(
      partnership.service.trusteeships[0].bankAccount?.remittanceReconciliationFrequency ||
        '0 0,12 * * *',
      { startAt: timestamped, matchCount: 1 },
    )[0],
    settlementScheduleDueNotifyAt: getFutureMatches(
      partnership.service.trusteeships[0].bankAccount?.settlementScheduleFrequency || '0 1 * * *',
      { startAt: timestamped, matchCount: 1 },
    )[0],
    settlementNextDueAt: getFutureMatches(
      partnership.service.trusteeships[0].bankAccount?.settlementReconciliationFrequency ||
        '0 3 * * *',
      { startAt: timestamped, matchCount: 1 },
    )[0],
    acknowledgementId: acknowledgement?.id,
    acknowledgementStatus: acknowledgement?.status,
    acknowledgementTimestamp: acknowledgement?.timestamp.toISOString(),
    remittanceId: acknowledgement?.remittance?.id,
    remittanceStatus: acknowledgement?.remittance?.status,
    remittanceAdviceTimestamp: acknowledgement?.remittance?.createdAt.toISOString(),
    remittanceDueBy: acknowledgement?.remittance?.dueBy?.toISOString(),
    remittanceRecordId: acknowledgement?.remittance?.remittanceRecords[0].id,
    remittanceRecordTimestamp:
      acknowledgement?.remittance?.remittanceRecords[0].timestamp.toISOString(),
    settlementScheduleId: settlementSchedule?.id,
    settlementScheduleStatus: settlementSchedule?.status,
    settlementScheduleTimestamp: settlementSchedule?.createdAt.toISOString(),
    settlementRecordId: settlementSchedule?.settlementRecords[0].id,
    settlementRecordTimestamp: settlementSchedule?.settlementRecords[0].timestamp.toISOString(),
  };
}
async function verify(partnershipId: number, pointId: number) {
  const { service, campaign, merchant } = await prisma.partnership.findUniqueOrThrow({
    where: {
      id: partnershipId,
      merchant: {
        is: {
          sites: {
            every: {
              points: {
                every: {
                  id: pointId,
                },
              },
            },
          },
        },
      },
    },
    select: {
      service: {
        select: {
          tag: true,
          tagVersion: true,
        },
      },
      campaign: {
        select: {
          tag: true,
          charity: {
            select: {
              tag: true,
            },
          },
        },
      },
      merchant: {
        select: {
          tag: true,
          sites: {
            select: {
              tag: true,
              points: {
                select: {
                  tag: true,
                  currency: true,
                },
                where: {
                  id: pointId,
                },
              },
            },
            where: {
              points: {
                every: {
                  id: pointId,
                },
              },
            },
          },
        },
      },
    },
  });
  return {
    version: service.tagVersion,
    service: service.tag,
    charity: campaign.charity.tag,
    campaign: campaign.tag,
    merchant: merchant.tag,
    site: merchant.sites[0].tag,
    point: merchant.sites[0].points[0].tag,
    currency: merchant.sites[0].points[0].currency,
  };
}
