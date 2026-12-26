import type { PrismaClient } from '@/database/resources/client';
import { DonationStatus, TrackingStatus } from '@/database/resources/enums';
import { withCurrency } from '@/libraries/money';
import { getPrisma } from '@/libraries/prisma';
import { sendPush, type PushMessage } from '@/libraries/web-push/client';

type Names = { amount: string; partner: string; charity: string };

/** The donation statuses worth an update, and what the update says. */
const UPDATES: {
  status: TrackingStatus;
  from: DonationStatus[];
  body: (names: Names) => string;
}[] = [
  {
    status: TrackingStatus.DELAYED,
    from: [DonationStatus.DELAYED],
    body: ({ amount, charity }) => `Your ${amount} donation to ${charity} is running late.`,
  },
  {
    status: TrackingStatus.REMITTED,
    from: [DonationStatus.REMITTED, DonationStatus.SCHEDULED],
    body: ({ amount, partner, charity }) =>
      `${partner} has passed on your ${amount} donation to ${charity}.`,
  },
  {
    status: TrackingStatus.PENDING,
    from: [DonationStatus.PENDING],
    body: ({ amount, charity }) =>
      `The payment of your ${amount} donation to ${charity} is pending.`,
  },
  {
    status: TrackingStatus.RELEASED,
    from: [DonationStatus.RELEASED],
    body: ({ amount, charity }) => `Your ${amount} donation has reached ${charity}.`,
  },
];

/**
 * Tells followers about donations that moved since their last update. The tracking
 * status is claimed before sending, so overlapping or retried runs never notify twice.
 */
export async function notifyFollowers(client: PrismaClient = getPrisma()) {
  let sent = 0;
  for (const update of UPDATES) {
    const trackings = await client.tracking.findMany({
      where: { status: { not: update.status }, donation: { status: { in: update.from } } },
      select: {
        id: true,
        status: true,
        user: {
          select: {
            pushSubscriptions: true,
            trackerProfiles: { where: { notificationsEnabled: false }, select: { id: true } },
          },
        },
        donation: {
          select: {
            tag: true,
            amount: true,
            currency: true,
            partnership: {
              select: {
                merchant: { select: { name: true } },
                campaign: { select: { charity: { select: { name: true } } } },
              },
            },
          },
        },
      },
    });

    for (const { id, status, user, donation } of trackings) {
      const claimed = await client.tracking.updateMany({
        where: { id, status },
        data: { status: update.status },
      });
      if (claimed.count === 0 || user.trackerProfiles.length > 0) continue;

      const { merchant, campaign } = donation.partnership;
      const message: PushMessage = {
        title: 'Donation update',
        body: update.body({
          amount: withCurrency(donation.amount, ['en-MY', donation.currency ?? 'MYR']),
          partner: merchant.name ?? 'The partner',
          charity: campaign.charity.name ?? 'the charity',
        }),
        url: `/donations/${encodeURIComponent(donation.tag)}`,
        tag: donation.tag,
      };
      const results = await Promise.allSettled(
        user.pushSubscriptions.map(async (subscription) => {
          if ((await sendPush(subscription, message)) === 'sent') return true;
          await client.pushSubscription.deleteMany({ where: { id: subscription.id } });
          return false;
        }),
      );
      for (const result of results) {
        if (result.status === 'rejected') {
          console.error('Failed to send a donation update', donation.tag, result.reason);
        } else if (result.value) sent += 1;
      }
    }
  }
  return { sent };
}

/** People with notifications on who still have an update to come, so may hear about the next one. */
export async function countNotifiableFollowers(client: PrismaClient = getPrisma()) {
  return await client.user.count({
    where: {
      pushSubscriptions: { some: {} },
      trackerProfiles: { none: { notificationsEnabled: false } },
      trackings: { some: { status: { not: TrackingStatus.RELEASED } } },
    },
  });
}
