import { PrismaClientKnownRequestError } from '@/database/resources/internal/prismaNamespace';
import { DomainError } from '@/domain/errors';
import { AcknowledgementErrorCode } from '@/domain/errors/acknowledgement';
import { MerchantErrorCode } from '@/domain/errors/merchant';
import { PartnershipErrorCode } from '@/domain/errors/partnership';
import { ActionResult } from '@/domain/types';
export enum DonationErrorCode {
  DONATION_NOT_FOUND = 'DONATION_NOT_FOUND',
  DONATION_DUPLICATE = 'DONATION_DUPLICATE',
  INVALID_AMOUNT = 'DONATION_INVALID_AMOUNT',
}
export function mapDonateError<T = never>(err: unknown): ActionResult<T> {
  // --- Prisma unique constraint (duplicate donation tag)
  // Other models can also collide while a donation is created; those are not duplicate donations.
  if (
    err instanceof PrismaClientKnownRequestError &&
    err.code === 'P2002' &&
    err.meta?.modelName === 'Donation'
  ) {
    return {
      ok: false,
      errorCode: DonationErrorCode.DONATION_DUPLICATE,
      message: 'This donation has already been recorded.',
    };
  }

  // --- Domain errors (the sane path)
  if (err instanceof DomainError) {
    switch (err.code) {
      // Partnership / point issues
      case PartnershipErrorCode.PARTNERSHIP_NOT_FOUND:
        return {
          ok: false,
          errorCode: err.code,
          field: 'partnershipId',
          message: 'This checkout cannot accept donations right now.',
        };

      case MerchantErrorCode.POINT_NOT_FOUND:
        return {
          ok: false,
          errorCode: err.code,
          field: 'pointId',
          message: 'This checkout cannot accept donations right now.',
        };

      // case PartnershipErrorCode.PARTNERSHIP_INACTIVE:
      //   return {
      //     ok: false,
      //     errorCode: err.code,
      //     message: 'This partnership is not active.',
      //   };

      // Acknowledgement lifecycle
      case AcknowledgementErrorCode.ACKNOWLEDGEMENT_CANNOT_OPEN:
        return {
          ok: false,
          errorCode: err.code,
          message: 'Unable to open acknowledgement at this time.',
        };

      // Donation-specific
      case DonationErrorCode.INVALID_AMOUNT:
        return {
          ok: false,
          errorCode: err.code,
          field: 'amount',
          message: 'Invalid donation amount.',
        };

      default:
        return {
          ok: false,
          errorCode: err.code,
          message: 'Donation could not be processed.',
        };
    }
  }

  // --- Unknown garbage
  return {
    ok: false,
    errorCode: 'UNKNOWN_ERROR',
    message: 'Donation could not be processed. Please try again.',
  };
}
