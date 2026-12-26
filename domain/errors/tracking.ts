import { DomainError, DomainErrorCode } from '@/domain/errors';
import type { ActionResult } from '@/domain/types';
import { CharityErrorCode } from './charity';
import { MerchantErrorCode } from '@/domain/errors/merchant';
import { DonationErrorCode } from '@/domain/errors/donation';

export enum TrackingErrorCode {
  TRACKER_NOT_FOUND = 'TRACKING_TRACKER_NOT_FOUND',
  PHONE_MISSING = 'TRACKING_PHONE_MISSING',
  TRACKING_NOT_FOUND = 'TRACKING_NOT_FOUND',
}

export function mapFollowError(err: DomainError<DomainErrorCode>): ActionResult<void> {
  switch (err.code) {
    case TrackingErrorCode.TRACKER_NOT_FOUND:
      return {
        ok: false,
        errorCode: err.code,
        field: 'userId',
        message: 'User not found.',
      };

    case DonationErrorCode.DONATION_NOT_FOUND:
      return {
        ok: false,
        errorCode: err.code,
        field: 'donationTag',
        message: 'Donation tag not found.',
      };

    case TrackingErrorCode.PHONE_MISSING:
      return {
        ok: false,
        errorCode: err.code,
        field: 'phoneNumber',
        message: 'Add a phone number to receive updates.',
      };

    case CharityErrorCode.CHARITY_NAME_MISSING:
      return {
        ok: false,
        errorCode: err.code,
        message: 'Charity information is incomplete.',
      };

    case MerchantErrorCode.MERCHANT_SITE_NAME_MISSING:
      return {
        ok: false,
        errorCode: err.code,
        message: 'Merchant site information is missing.',
      };

    default:
      return {
        ok: false,
        errorCode: err.code,
        message: 'This action cannot be completed right now.',
      };
  }
}
export function mapUnfollowError(err: DomainError<DomainErrorCode>): ActionResult<void> {
  switch (err.code) {
    case TrackingErrorCode.TRACKING_NOT_FOUND:
      return { ok: false, errorCode: err.code, message: 'Tracking not found' };
    default:
      return { ok: false, errorCode: err.code, message: 'Unable to unfollow' };
  }
}
