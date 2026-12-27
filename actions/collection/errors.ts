import { describeRefusal } from '@/actions/errors';
import type { ActionFailure } from '@/actions/result';
import { DomainError } from '@/domain/errors';
import { AcknowledgementErrorCode } from '@/domain/errors/acknowledgement';
import { DonationErrorCode } from '@/domain/errors/donation';
import { MerchantErrorCode } from '@/domain/errors/merchant';
import { PartnershipErrorCode } from '@/domain/errors/partnership';

const refusals = {
  [PartnershipErrorCode.PARTNERSHIP_NOT_FOUND]: {
    field: 'partnershipId',
    message: 'This checkout cannot accept donations right now.',
  },
  [MerchantErrorCode.POINT_NOT_FOUND]: {
    field: 'pointId',
    message: 'This checkout cannot accept donations right now.',
  },
  [AcknowledgementErrorCode.ACKNOWLEDGEMENT_CANNOT_OPEN]: {
    message: 'Unable to open acknowledgement at this time.',
  },
  [DonationErrorCode.INVALID_AMOUNT]: { field: 'amount', message: 'Invalid donation amount.' },
  [DonationErrorCode.DONATION_DUPLICATE]: { message: 'This donation has already been recorded.' },
};

/** Whatever went wrong, the donor stays at the checkout and is told. The service has logged it. */
export function describeDonationFailure(error: unknown): ActionFailure {
  if (error instanceof DomainError) {
    return describeRefusal(error, refusals, 'Donation could not be processed.');
  }
  return {
    ok: false,
    errorCode: 'UNKNOWN_ERROR',
    message: 'Donation could not be processed. Please try again.',
  };
}
