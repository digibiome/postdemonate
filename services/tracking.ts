'use server';
import { prisma } from '@/libraries/globals';
import { getDateTimeLocale, RM } from '@/libraries/utilities';
import { getFutureMatches } from '@datasert/cronjs-matcher';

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
          partnership: {
            select: {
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
                                  settlementScheduleFrequency: true,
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
                  id: true,
                  status: true,
                  createdAt: true,
                  remittanceRecords: {
                    select: {
                      id: true,
                      timestamp: true,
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
              settlementRecords: {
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
  });
}

export async function isFollowing({ userId, donationId }: { userId: string; donationId: number }) {
  const tracking = await prisma.tracking.findFirst({
    where: {
      userId: userId,
      donationId: donationId,
    },
    select: {
      id: true,
    },
  });
  return tracking ? true : false;
}
export async function notifyTracking({
  phoneNumber,
  donation,
}: {
  phoneNumber: string;
  donation: {
    tag: string;
    amount: string;
    timestamp: string;
    merchant: string;
    campaign: string;
    charity: string;
    status: string;
  };
}) {
  console.log(phoneNumber);
  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');
  myHeaders.append(
    'Authorization',
    `Bearer ${process.env.WHATSAPP_SYSTEM_USER_ACCESS_TOKEN || ''}`,
  );
  const raw = JSON.stringify({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: `${phoneNumber}`,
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
              text: `${donation.amount}`,
            },
            {
              type: 'text',
              parameter_name: 'timestamp',
              text: `${donation.timestamp}`,
            },
            {
              type: 'text',
              parameter_name: 'merchant',
              text: `${donation.merchant}`,
            },
            {
              type: 'text',
              parameter_name: 'campaign',
              text: `${donation.campaign}`,
            },
            {
              type: 'text',
              parameter_name: 'charity',
              text: `${donation.charity}`,
            },
            {
              type: 'text',
              parameter_name: 'status',
              text: `${donation.status}`,
            },
          ],
        },
        {
          type: 'button',
          sub_type: 'URL',
          index: 0,
          parameters: [{ type: 'text', text: `${donation.tag}` }],
        },
      ],
    },
  });

  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: raw,
  };

  try {
    const response = await fetch(
      `https://graph.facebook.com/v22.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      requestOptions,
    );
    const result = await response.text();
    console.log(result);
  } catch (error) {
    console.error(error);
  }
}
export async function notifyDelivery({
  phoneNumber,
  donation,
}: {
  phoneNumber: string;
  donation: {
    amount: string;
    timestamp: string;
    merchant: string;
    merchantSlug: string;
    campaign: string;
    charity: string;
    charitySlug: string;
    releasedAt: string;
  };
}) {
  console.log(phoneNumber);
  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');
  myHeaders.append(
    'Authorization',
    `Bearer ${process.env.WHATSAPP_SYSTEM_USER_ACCESS_TOKEN || ''}`,
  );
  const raw = JSON.stringify({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: `${phoneNumber}`,
    type: 'template',
    template: {
      name: 'released',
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
              text: `${donation.amount}`,
            },
            {
              type: 'text',
              parameter_name: 'timestamp',
              text: `${donation.timestamp}`,
            },
            {
              type: 'text',
              parameter_name: 'merchant',
              text: `${donation.merchant}`,
            },
            {
              type: 'text',
              parameter_name: 'campaign',
              text: `${donation.campaign}`,
            },
            {
              type: 'text',
              parameter_name: 'charity',
              text: `${donation.charity}`,
            },
            {
              type: 'text',
              parameter_name: 'released_at',
              text: `${donation.releasedAt}`,
            },
          ],
        },
        {
          type: 'button',
          sub_type: 'URL',
          index: 0,
          parameters: [{ type: 'text', text: `merchants/${donation.merchantSlug}` }],
        },
        {
          type: 'button',
          sub_type: 'URL',
          index: 1,
          parameters: [{ type: 'text', text: `charities/${donation.charitySlug}` }],
        },
      ],
    },
  });

  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: raw,
  };

  try {
    const response = await fetch(
      `https://graph.facebook.com/v22.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      requestOptions,
    );
    const result = await response.text();
    console.log(result);
  } catch (error) {
    console.error(error);
  }
}
export async function follow({ userId, donationId }: { userId: string; donationId: number }) {
  const tracker = await prisma.tracking.create({
    data: {
      userId: userId,
      donationId: donationId,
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
  await notifyTracking({
    phoneNumber: tracker?.user.phoneNumber ?? '',
    donation: {
      tag: tracker?.donation.tag ?? '',
      amount: RM(tracker?.donation.amount ?? 0),
      timestamp: getDateTimeLocale(tracker?.donation.timestamp),
      merchant: tracker?.donation.point.site.name ?? '',
      campaign: tracker?.donation.partnership.campaign.name ?? '',
      charity: tracker?.donation.partnership.campaign.charity.name ?? '',
      status: `We will let you know once the donation has been released tentatively at ${getDateTimeLocale(
        new Date(
          getFutureMatches(
            tracker?.donation.partnership.service.trusteeships[0].bankAccount
              ?.settlementReconciliationFrequency || '0 3 * * *',
            {
              startAt: tracker?.donation.timestamp.toISOString() ?? new Date().toISOString(),
              matchCount: 1,
            },
          )[0],
        ),
      )}`,
    },
  });
  return tracker ? true : false;
}
export async function unfollow({ userId, donationId }: { userId: string; donationId: number }) {
  const tracker = await prisma.tracking.delete({
    where: {
      tracker: {
        userId: userId,
        donationId: donationId,
      },
    },
    select: {
      id: true,
    },
  });
  return tracker ? false : true;
}
