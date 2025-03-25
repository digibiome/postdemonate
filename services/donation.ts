import { prisma } from '@/libraries/globals';
import { open } from './acknowledgment';
import { formatAmount, formatTimestamp, taggify } from '@/libraries/utilities';
import { AcknowledgementStatus, DonationStatus } from '@prisma/client';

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
export async function read(tag: string) {
  return await prisma.donation.findUniqueOrThrow({
    where: {
      tag: tag,
    },
    select: {
      amount: true,
      timestamp: true,
      tag: true,
      status: true,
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
          url: true,
          cta: true,
          campaign: {
            select: {
              name: true,
              slug: true,
              summary: true,
              about: true,
              message: true,
              url: true,
              cta: true,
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
          service: {
            select: {
              trusteeships: {
                select: {
                  trustee: {
                    select: {
                      org: {
                        select: {
                          bankAccounts: {
                            select: {
                              settlementReconciliationFrequency: true,
                            },
                          },
                        },
                      },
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
          remittance: {
            select: {
              id: true,
              status: true,
              createdAt: true,
              remittanceSettlement: {
                select: {
                  settlement: {
                    select: {
                      id: true,
                      status: true,
                    },
                  },
                },
              },
              remittanceRecords: {
                select: {
                  timestamp: true,
                  bankRecord: {
                    select: {
                      id: true,
                      timestamp: true,
                    },
                  },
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
          settlement: {
            select: {
              status: true,
            },
          },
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
