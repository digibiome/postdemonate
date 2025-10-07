'use server';
import { prisma } from '@/libraries/globals';
import { getDateTimeLocale, RM, whatsapp } from '@/libraries/utilities';
import { DonationStatus } from '@prisma/client';
import { revalidatePath } from 'next/cache';

// tracking report
export async function tag(id: string) {
  return await prisma.tracking.findUniqueOrThrow({
    where: {
      id: Number(id),
    },
    select: {
      donation: {
        select: {
          tag: true,
        },
      },
    },
  });
}
export async function track(id: string) {
  return await prisma.tracking.findUniqueOrThrow({
    where: {
      id: Number(id),
    },
    select: {
      donation: {
        select: {
          tag: true,
          currency: true,
          amount: true,
          timestamp: true,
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
                          settlementScheduleFrequency: true,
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
              dueClose: true,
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
                  remittanceRecords: {
                    select: {
                      tag: true,
                      timestamp: true,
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
          settlementSchedule: {
            select: {
              tag: true,
              status: true,
              createdAt: true,
              updatedAt: true,
              releasedAt: true,
              settlementRecords: {
                select: {
                  tag: true,
                  timestamp: true,
                },
              },
            },
          },
        },
      },
    },
  });
}
export type TrackerDonation = Awaited<ReturnType<typeof getTrackerDonations>>;
export async function getTrackerDonations(userId: string) {
  const trackerDonation = await prisma.tracking.findMany({
    where: {
      userId: userId,
    },
    // take: 10,
    orderBy: {
      donation: {
        timestamp: 'desc',
      },
    },
    select: {
      donation: {
        select: {
          tag: true,
          currency: true,
          amount: true,
          timestamp: true,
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
                          settlementScheduleFrequency: true,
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
              dueClose: true,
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
                  remittanceRecords: {
                    select: {
                      tag: true,
                      timestamp: true,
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
          settlementSchedule: {
            select: {
              tag: true,
              status: true,
              createdAt: true,
              updatedAt: true,
              releasedAt: true,
              settlementRecords: {
                select: {
                  tag: true,
                  timestamp: true,
                },
              },
            },
          },
        },
      },
    },
  });
  //  revalidatePath('/donations');
  return trackerDonation;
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
export async function follow({
  userId,
  donationTag,
  timezone = 'Asia/Kuala_lumpur',
}: {
  userId: string;
  donationTag: string;
  timezone?: string;
}) {
  const tracker = await prisma.tracking.upsert({
    where: {
      tracker: {
        userId,
        donationTag,
      },
    },
    update: {},
    create: {
      userId,
      donationTag,
      timezone,
    },
    select: {
      id: true,
      timezone: true,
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
          dueRelease: true,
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
            },
          },
        },
      },
    },
  });
  if (tracker.user.phoneNumber) {
    const status =
      tracker.donation.status === DonationStatus.RELEASED
        ? 'This donation has been released'
        : `We will let you know once the donation has been released tentatively at ${getDateTimeLocale(
            tracker.donation.dueRelease,
            timezone,
          )}`;
    const text = message(tracker.user.phoneNumber, {
      tag: tracker.id,
      amount: RM(tracker.donation.amount),
      timestamp: getDateTimeLocale(tracker.donation.timestamp, timezone),
      site: tracker.donation.point.site.name ?? '',
      charity: tracker.donation.partnership.campaign.charity.name ?? '',
    });
    const response = await whatsapp(text);
    if (response?.messages[0].message_status === 'accepted') {
      await prisma.tracking.update({
        where: { id: tracker.id },
        data: { followingMessageId: response.messages[0].id },
      });
    }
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
  revalidatePath('/donations');
  return tracker ? false : true;
}

// following notification
type FollowingDTO = {
  tag: number;
  amount: string;
  timestamp: string;
  site: string;
  charity: string;
};
function message(to: string, following: FollowingDTO) {
  return JSON.stringify({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'template',
    template: {
      name: 'followed',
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
              parameter_name: 'charity',
              text: `${following.charity}`,
            },
            {
              type: 'text',
              parameter_name: 'timestamp',
              text: `${following.timestamp}`,
            },
            {
              type: 'text',
              parameter_name: 'site',
              text: `${following.site}`,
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
