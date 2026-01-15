import { prisma } from '@/libraries/prisma';
import { DonationStatus, TrackingStatus } from '@/database/resources/enums';

export async function getRemittanceNotifiables() {
  return await prisma.tracking.findMany({
    where: {
      status: { in: [TrackingStatus.TRACKING, TrackingStatus.DELAYED] },
      donation: { status: DonationStatus.ISSUED },
    },
    select: {
      id: true,
      user: {
        select: {
          phoneNumber: true,
        },
      },
      donation: {
        select: {
          tag: true,
          amount: true,
          partnership: {
            select: {
              merchant: {
                select: {
                  name: true,
                },
              },
              campaign: {
                select: {
                  charity: {
                    select: {
                      name: true,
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
export async function getDelayedRemittanceNotifiables() {
  return await prisma.tracking.findMany({
    where: {
      status: TrackingStatus.TRACKING,
      donation: { status: DonationStatus.DELAYED },
    },
    select: {
      id: true,
      user: {
        select: {
          phoneNumber: true,
        },
      },
      donation: {
        select: {
          tag: true,
          amount: true,
          partnership: {
            select: {
              campaign: {
                select: {
                  charity: {
                    select: {
                      name: true,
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
export async function getSettlementNotifiables() {
  return await prisma.tracking.findMany({
    where: {
      status: { in: [TrackingStatus.REMITTED, TrackingStatus.PENDING] },
      donation: { status: DonationStatus.RELEASED },
    },
    select: {
      id: true,
      user: {
        select: {
          phoneNumber: true,
        },
      },
      donation: {
        select: {
          tag: true,
          amount: true,
          partnership: {
            select: {
              campaign: {
                select: {
                  charity: {
                    select: {
                      name: true,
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
export async function getPendingSettlementNotifiables() {
  return await prisma.tracking.findMany({
    where: {
      status: { in: [TrackingStatus.REMITTED] },
      donation: { status: DonationStatus.PENDING },
    },
    select: {
      id: true,
      user: {
        select: {
          phoneNumber: true,
        },
      },
      donation: {
        select: {
          tag: true,
          amount: true,
          partnership: {
            select: {
              campaign: {
                select: {
                  charity: {
                    select: {
                      name: true,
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
