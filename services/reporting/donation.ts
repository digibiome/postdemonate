import 'server-only';
import { prisma } from '@/libraries/prisma';

export async function readDonation(tagQuery: string) {
  return await prisma.donation.findUniqueOrThrow({
    where: {
      tag: tagQuery,
    },
    select: {
      tag: true,
      currency: true,
      amount: true,
      createdAt: true,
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
                      reconciliationFrequency: true,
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
          closedBy: true,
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
              creditReconciliations: {
                select: {
                  reconciliation: {
                    select: {
                      tag: true,
                      createdAt: true,
                    },
                  },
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
      settlement: {
        select: {
          tag: true,
          paymentSchedule: {
            select: {
              tag: true,
            },
          },
          status: true,
          createdAt: true,
          updatedAt: true,
          releasedAt: true,
          debitReconciliations: {
            select: {
              reconciliation: {
                select: {
                  tag: true,
                  createdAt: true,
                },
              },
            },
          },
        },
      },
    },
  });
}
