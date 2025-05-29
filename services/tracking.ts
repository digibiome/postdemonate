'use server';
import { prisma } from '@/libraries/globals';
import { getDateTimeLocale, getFutureDate, RM, whatsapp } from '@/libraries/utilities';
import { DonationStatus } from '@prisma/client';

// tracking report
export async function getTrackerDonations(userId: string) {
  return await prisma.tracking.findMany({
    where: {
      userId: userId,
    },
    take: 10,
    select: {
      donation: {
        select: {
          tag: true,
          amount: true,
          status: true,
          timestamp: true,
          dueRelease: true,
          partnership: {
            select: {
              service: {
                select: {
                  trusteeships: {
                    select: {
                      bankAccount: {
                        select: {
                          settlementScheduleFrequency: true,
                        },
                      },
                    },
                  },
                },
              },
              merchant: {
                select: {
                  name: true,
                  slug: true,
                  remittanceAdviceFrequency: true,
                },
              },
              campaign: {
                select: {
                  name: true,
                  slug: true,
                  charity: {
                    select: {
                      name: true,
                      slug: true,
                    },
                  },
                },
              },
            },
          },
          acknowledgement: {
            select: {
              remittance: {
                select: {
                  tag: true,
                  status: true,
                  createdAt: true,
                  receivedAt: true,
                },
              },
            },
          },
          settlementSchedule: {
            select: {
              tag: true,
              status: true,
              createdAt: true,
              releasedAt: true,
            },
          },
        },
      },
    },
  });
}
export async function isFollowing({
  userId,
  donationTag,
}: {
  userId: string;
  donationTag: string;
}) {
  const tracking = await prisma.tracking.findFirst({
    where: {
      userId: userId,
      donationTag: donationTag,
    },
    select: {
      id: true,
    },
  });
  console.log('tracking:');
  console.dir(tracking);
  return tracking ? true : false;
}

// follow actions
export async function follow({ userId, donationTag }: { userId: string; donationTag: string }) {
  const tracker = await prisma.tracking.create({
    data: {
      userId: userId,
      donationTag: donationTag,
    },
    select: {
      user: {
        select: {
          phoneNumber: true,
        },
      },
      donation: {
        select: {
          tag: true,
          amount: true,
          timestamp: true,
          status: true,
          point: {
            select: {
              site: {
                select: {
                  name: true,
                  merchant: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
          },
          partnership: {
            select: {
              campaign: {
                select: {
                  name: true,
                  charity: {
                    select: {
                      name: true,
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
  });
  if (tracker.user.phoneNumber) {
    const status = DonationStatus.RELEASED
      ? 'This donation has been released'
      : `We will let you know once the donation has been released tentatively at ${getDateTimeLocale(
          getFutureDate(
            tracker.donation.partnership.service.trusteeships[0].bankAccount
              ?.settlementReconciliationFrequency || '0 3 * * *',
            tracker.donation.timestamp,
          ),
        )}`;
    const text = message(tracker.user.phoneNumber, {
      tag: tracker.donation.tag,
      amount: RM(tracker.donation.amount ?? 0),
      timestamp: getDateTimeLocale(tracker.donation.timestamp),
      merchant: tracker.donation.point.site.name ?? '',
      campaign: tracker.donation.partnership.campaign.name ?? '',
      charity: tracker.donation.partnership.campaign.charity.name ?? '',
      status,
    });
    whatsapp(text);
  }
  return tracker ? true : false;
}
export async function unfollow({ userId, donationTag }: { userId: string; donationTag: string }) {
  const tracker = await prisma.tracking.delete({
    where: {
      tracker: {
        userId: userId,
        donationTag: donationTag,
      },
    },
    select: {
      id: true,
    },
  });
  return tracker ? false : true;
}

// following notification
type FollowingDTO = {
  tag: string;
  amount: string;
  timestamp: string;
  merchant: string;
  campaign: string;
  charity: string;
  status: string;
};
function message(to: string, following: FollowingDTO) {
  return JSON.stringify({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'template',
    template: {
      name: 'follow',
      language: {
        code: 'en',
      },
      components: [
        {
          type: 'body',
          parameters: [
            {
              type: 'text',
              parameter_name: 'amount',
              text: `${following.amount}`,
            },
            {
              type: 'text',
              parameter_name: 'timestamp',
              text: `${following.timestamp}`,
            },
            {
              type: 'text',
              parameter_name: 'merchant',
              text: `${following.merchant}`,
            },
            {
              type: 'text',
              parameter_name: 'campaign',
              text: `${following.campaign}`,
            },
            {
              type: 'text',
              parameter_name: 'charity',
              text: `${following.charity}`,
            },
            {
              type: 'text',
              parameter_name: 'status',
              text: `${following.status}`,
            },
          ],
        },
        {
          type: 'button',
          sub_type: 'URL',
          index: 0,
          parameters: [{ type: 'text', text: `${following.tag}` }],
        },
      ],
    },
  });
}
