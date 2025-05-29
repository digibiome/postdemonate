import { prisma } from '@/libraries/globals';

export async function verify(partnershipId: number, pointId: number) {
  return await prisma.point.findUniqueOrThrow({
    where: {
      id: pointId,
      site: {
        merchant: {
          partnerships: {
            some: {
              id: partnershipId,
            },
          },
        },
      },
    },
    select: {
      tag: true,
      site: {
        select: {
          tag: true,
          merchant: {
            select: {
              tag: true,
              remittanceDue: true,
              partnerships: {
                where: {
                  id: partnershipId,
                },
                select: {
                  service: {
                    select: {
                      tag: true,
                      tagVersion: true,
                      trusteeships: {
                        select: {
                          bankAccount: {
                            select: {
                              settlementReconciliationFrequency: true,
                            },
                          },
                        },
                      },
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
                },
              },
            },
          },
        },
      },
    },
  });
}
