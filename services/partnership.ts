import { prisma } from '../libraries/globals';

export async function verify(partnershipId: number, pointId: number) {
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
  if (partnership === null) {
    throw "Partnership doesn't exist";
  }
  return {
    version: partnership.service.tagVersion,
    service: partnership.service.tag,
    charity: partnership.campaign.charity.tag,
    campaign: partnership.campaign.tag,
    merchant: partnership.merchant.tag,
    site: partnership.merchant.sites[0].tag,
    point: partnership.merchant.sites[0].points[0].tag,
    currency: partnership.merchant.sites[0].points[0].currency,
  };
}
