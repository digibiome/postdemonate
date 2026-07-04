import { DonationStatus, TrackingStatus } from '@/database/resources/enums';
import { DomainError } from '@/domain/errors';
import { DonationErrorCode } from '@/domain/errors/donation';
import { TrackingErrorCode } from '@/domain/errors/tracking';
import { prisma } from '@/libraries/prisma';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';

export async function verifyTrackerWithClient(client: TransactionClient, userId: string) {
  const user = await client.user.findFirst({
    where: {
      id: userId,
    },
    select: {
      id: true,
      phoneNumber: true,
      phoneNumberVerified: true,
      isAnonymous: true,
    },
  });
  if (user === null) throw new DomainError(TrackingErrorCode.TRACKER_NOT_FOUND);
  return user;
}
export async function verifyTracker(userId: string) {
  return await verifyTrackerWithClient(prisma, userId);
}
export async function verifyDonationForTrackingWithClient(
  client: TransactionClient,
  donationTag: string,
) {
  const donation = await client.donation.findFirst({
    where: {
      tag: donationTag,
    },
    select: {
      tag: true,
      amount: true,
      createdAt: true,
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
          serviceId: true,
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
  });
  if (donation === null) throw new DomainError(DonationErrorCode.DONATION_NOT_FOUND);
  const { point, partnership, ...details } = donation;
  return {
    details,
    serviceId: partnership.serviceId,
    names: {
      merchant: point.site.merchant.name,
      site: point.site.name,
      campaign: partnership.campaign.name,
      charity: partnership.campaign.charity.name,
    },
  };
}
export async function verifyDonationForTracking(donationTag: string) {
  return await verifyDonationForTrackingWithClient(prisma, donationTag);
}
export async function verifyTrackingWithClient(
  client: TransactionClient,
  {
    userId,
    donationTag,
  }: {
    userId: string;
    donationTag: string;
  },
) {
  const tracking = await client.tracking.findUnique({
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
  if (tracking === null) throw new DomainError(TrackingErrorCode.TRACKING_NOT_FOUND);
  return tracking;
}
export async function verifyTracking(input: { userId: string; donationTag: string }) {
  return await verifyTrackingWithClient(prisma, input);
}
export function getTrackingStatus(donationStatus: DonationStatus) {
  switch (donationStatus) {
    case DonationStatus.RELEASED:
      return TrackingStatus.RELEASED;
    case DonationStatus.PENDING:
      return TrackingStatus.PENDING;
    case DonationStatus.SCHEDULED:
    case DonationStatus.REMITTED:
      return TrackingStatus.REMITTED;
    case DonationStatus.DELAYED:
      return TrackingStatus.DELAYED;
    default:
      return TrackingStatus.TRACKING;
  }
}
