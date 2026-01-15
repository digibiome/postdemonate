import { DonationStatus, TrackingStatus } from '@/database/resources/enums';
import { DomainError } from '@/domain/errors';
import { DonationErrorCode } from '@/domain/errors/donation';
import { TrackingErrorCode } from '@/domain/errors/tracking';
import { required } from '@/domain/utilities';
import { prisma } from '@/libraries/prisma';

export async function verifyTracker(userId: string) {
  const user = await prisma.user.findFirst({
    where: {
      id: userId,
    },
    select: {
      id: true,
      phoneNumber: true,
    },
  });
  if (user === null) throw new DomainError(TrackingErrorCode.TRACKER_NOT_FOUND);
  return user;
}
export async function verifyDonationForTracking(donationTag: string) {
  const donation = await prisma.donation.findFirst({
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
    names: {
      merchant: point.site.merchant.name,
      site: point.site.name,
      campaign: partnership.campaign.name,
      charity: partnership.campaign.charity.name,
    },
  };
}
export async function verifyTracking({
  userId,
  donationTag,
}: {
  userId: string;
  donationTag: string;
}) {
  const tracking = await prisma.tracking.findUnique({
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
