import { prisma } from '@/libraries/prisma';
import { DonationStatus, TrackingStatus } from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';

export async function getRemittanceNotifiables(client: TransactionClient = prisma) {
  return await client.tracking.findMany({
    where: {
      user: {
        trackerProfiles: {
          some: {
            whatsappNotificationsEnabled: true,
            service: { tag: 'KUL' },
          },
        },
      },
      status: { in: [TrackingStatus.TRACKING, TrackingStatus.DELAYED] },
      donation: {
        status: DonationStatus.ISSUED,
        partnership: { service: { tag: 'KUL' } },
      },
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
export async function getDelayedRemittanceNotifiables(client: TransactionClient = prisma) {
  return await client.tracking.findMany({
    where: {
      user: {
        trackerProfiles: {
          some: {
            whatsappNotificationsEnabled: true,
            service: { tag: 'KUL' },
          },
        },
      },
      status: TrackingStatus.TRACKING,
      donation: {
        status: DonationStatus.DELAYED,
        partnership: { service: { tag: 'KUL' } },
      },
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
export async function getSettlementNotifiables(client: TransactionClient = prisma) {
  return await client.tracking.findMany({
    where: {
      user: {
        trackerProfiles: {
          some: {
            whatsappNotificationsEnabled: true,
            service: { tag: 'KUL' },
          },
        },
      },
      status: { in: [TrackingStatus.REMITTED, TrackingStatus.PENDING] },
      donation: {
        status: DonationStatus.RELEASED,
        partnership: { service: { tag: 'KUL' } },
      },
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
export async function getPendingSettlementNotifiables(client: TransactionClient = prisma) {
  return await client.tracking.findMany({
    where: {
      user: {
        trackerProfiles: {
          some: {
            whatsappNotificationsEnabled: true,
            service: { tag: 'KUL' },
          },
        },
      },
      status: { in: [TrackingStatus.REMITTED] },
      donation: {
        status: DonationStatus.PENDING,
        partnership: { service: { tag: 'KUL' } },
      },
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
