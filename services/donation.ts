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
              settlements: {
                select: {
                  id: true,
                  status: true,
                  remittances: {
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
  return donation;
}
