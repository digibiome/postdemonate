import { describeRefusal } from '@/actions/errors';
import { DonationErrorCode } from '@/domain/errors/donation';
import { TrackingErrorCode } from '@/domain/errors/tracking';

export function describeFollowRefusal(error: unknown) {
  return describeRefusal(
    error,
    {
      [TrackingErrorCode.TRACKER_NOT_FOUND]: { field: 'userId', message: 'User not found.' },
      [DonationErrorCode.DONATION_NOT_FOUND]: {
        field: 'donationTag',
        message: 'Donation tag not found.',
      },
    },
    'This action cannot be completed right now.',
  );
}

export function describeUnfollowRefusal(error: unknown) {
  return describeRefusal(
    error,
    { [TrackingErrorCode.TRACKING_NOT_FOUND]: { message: 'Tracking not found' } },
    'Unable to unfollow',
  );
}
