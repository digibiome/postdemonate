import { PrismaClient, Currency } from '@prisma/client';
import { formatAmount, formatTimestamp, taggify } from './utilities';
import { after } from 'next/server';

const globalForPrisma = global as unknown as { prisma: PrismaClient };
export const prisma = globalForPrisma.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export async function test() {
  console.log(await prisma.donation.findMany());
}

interface VerifyPartnershipDto {
  service: string | null;
  charity: string | null;
  campaign: string | null;
  merchant: string | null;
  site: string | null;
  point: number | null;
  currency: Currency;
}

export async function verifyPartnership(
  partnershipId: number,
  pointId: number,
): Promise<VerifyPartnershipDto> {
  const partnership = await prisma.partnership.findUnique({
    relationLoadStrategy: 'join',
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
    include: {
      service: {
        select: {
          tag: true,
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
  if (partnership === null) {
    throw "Partnership doesn't exist";
  }
  return {
    service: partnership.service.tag,
    charity: partnership.campaign.charity.tag,
    campaign: partnership.campaign.tag,
    merchant: partnership.merchant.tag,
    site: partnership.merchant.sites[0].tag,
    point: partnership.merchant.sites[0].points[0].tag,
    currency: partnership.merchant.sites[0].points[0].currency,
  };
}

interface CreateDonationDto {
  version: number;
  partnershipId: number;
  pointId: number;
  amount: number;
  timestamp: Date;
  tag?: string;
}

export async function createDonation(createDonationDto: CreateDonationDto) {
  after(() => {
    console.log('test');
  });
  createDonationDto.tag = taggify({
    version: createDonationDto.version,
    ...(await verifyPartnership(createDonationDto.partnershipId, createDonationDto.pointId)),
    amount: formatAmount(createDonationDto.amount),
    timestamp: formatTimestamp(createDonationDto.timestamp),
  });
  return prisma.donation.create({ data: createDonationDto });
}
