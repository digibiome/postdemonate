import { PrismaClientKnownRequestError } from '@/database/resources/internal/prismaNamespace';
import { DomainError, DomainErrorCode } from '@/domain/errors';
import { ActionResult } from '@/domain/types';
import { PartnershipErrorCode } from '@/domain/errors/partnership';
import { AcknowledgementErrorCode } from '@/domain/errors/acknowledgement';
import { MerchantErrorCode } from '@/domain/errors/merchant';
export enum DonationErrorCode {
  DONATION_NOT_FOUND,
  DONATION_DUPLICATE,
  INVALID_AMOUNT,
}
export function mapDonateError(err: unknown): ActionResult {
  // --- Prisma unique constraint (duplicate donation tag)
  if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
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
          message: 'Partnership not found.',
        };

      case MerchantErrorCode.POINT_NOT_FOUND:
        return {
          ok: false,
          errorCode: err.code,
          field: 'pointId',
          message: 'Point not found.',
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
    message: 'Unexpected error occurred while creating donation.',
  };
}
