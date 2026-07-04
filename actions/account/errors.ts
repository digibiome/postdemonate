import { DomainError } from '@/domain/errors';
import { ActivationErrorCode } from '@/domain/errors/activation';
import type { ActionError } from '@/domain/types';

export function mapOTPVerificationError(err: unknown): ActionError | undefined {
  if (!(err instanceof DomainError)) return undefined;

  switch (err.code) {
    case ActivationErrorCode.OTP_INCORRECT:
      return {
        errorCode: err.code,
        message: 'The OTP is incorrect.',
        field: 'otp',
      };
    case ActivationErrorCode.OTP_EXPIRED:
      return {
        errorCode: err.code,
        message: 'The OTP has expired. Request a new one.',
        field: 'otp',
      };
    case ActivationErrorCode.OTP_NOT_FOUND:
      return {
        errorCode: err.code,
        message: 'Request a new OTP before verifying.',
        field: 'otp',
      };
    case ActivationErrorCode.OTP_ATTEMPTS_EXCEEDED:
      return {
        errorCode: err.code,
        message: 'Too many attempts. Request a new OTP.',
        field: 'otp',
      };
    case ActivationErrorCode.OTP_VERIFICATION_FAILED:
      return {
        errorCode: err.code,
        message: 'Unable to verify this OTP.',
        field: 'otp',
      };
    case ActivationErrorCode.PHONE_ALREADY_REGISTERED:
      return {
        errorCode: err.code,
        message: 'This phone number is already registered.',
        field: 'phone',
      };
    default:
      return undefined;
  }
}
