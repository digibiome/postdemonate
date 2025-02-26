import { prisma } from '../libraries/prisma';
import { verify } from './partnership';
import { open } from './acknowledgment';
import { formatAmount, formatTimestamp, taggify } from '../libraries/utilities';
import { after } from 'next/server';
import { AcknowledgementStatus } from '@prisma/client';

export interface DonationRequest {
  partnershipId: number;
  pointId: number;
  amount: number;
  timestamp: Date;
}

export async function add(donationRequest: DonationRequest) {
  const partnership = await verify(donationRequest.partnershipId, donationRequest.pointId);
  const tag = taggify({
    ...partnership,
    amount: formatAmount(donationRequest.amount),
    timestamp: formatTimestamp(donationRequest.timestamp),
  });
  const acknowledgement = await open(donationRequest.partnershipId);
  await prisma.donation.create({
    data: {
      ...donationRequest,
      tag: tag,
      acknowledgementId: acknowledgement.id,
    },
  });
  return tag;
}
export async function read(tag: string) {
  const donation = await prisma.donation.findUnique({
    relationLoadStrategy: 'join',
    where: {
      tag: tag,
    },
    include: {
      point: {
        select: {
          site: {
            select: {
              name: true,
              merchant: {
                select: {
                  name: true,
                  slug: true,
                  summary: true,
                  about: true,
                  url: true,
                  acknowledgementFrequency: true,
                  remittanceAdviceFrequency: true,
                  remittanceDue: true,
                  remittanceSimulation: {
                    select: {
                      remittanceFrequency: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      partnership: {
        select: {
          message: true,
          campaign: {
            select: {
              name: true,
              slug: true,
              summary: true,
              about: true,
              url: true,
              charity: {
                select: {
                  name: true,
                  slug: true,
                  summary: true,
                  about: true,
                  url: true,
                },
              },
            },
          },
        },
      },
      acknowledgement: {
        select: {
          status: true,
        },
      },
    },
  });
  return donation;
}
