import { auth } from '@/libraries/better-auth/server';
import { DomainError } from '@/domain/errors';
import { ActivationErrorCode } from '@/domain/errors/activation';
import { prisma } from '@/libraries/prisma';
import { isAPIError } from 'better-auth/api';

type ActivationPhoneInput = {
  userId: string;
  callingCode: string;
  phone: string;
};

type ActivationOTPInput = {
  phoneNumber: string;
  otp: string;
  requestHeaders: Headers;
};

function translateOTPVerificationError(err: unknown) {
  if (!isAPIError(err)) return undefined;
  const apiError = err as { body?: { code?: string }; status?: string };

  switch (apiError.body?.code) {
    case 'INVALID_OTP':
      return new DomainError(ActivationErrorCode.OTP_INCORRECT);
    case 'OTP_EXPIRED':
      return new DomainError(ActivationErrorCode.OTP_EXPIRED);
    case 'OTP_NOT_FOUND':
      return new DomainError(ActivationErrorCode.OTP_NOT_FOUND);
    case 'TOO_MANY_ATTEMPTS':
      return new DomainError(ActivationErrorCode.OTP_ATTEMPTS_EXCEEDED);
    default:
      return apiError.status === 'BAD_REQUEST'
        ? new DomainError(ActivationErrorCode.OTP_VERIFICATION_FAILED)
        : undefined;
  }
}

export function formatActivationPhoneNumber({
  callingCode,
  phone,
}: Omit<ActivationPhoneInput, 'userId'>) {
  return callingCode + phone;
}

export async function setActivationPhoneNumber({
  userId,
  callingCode,
  phone,
}: ActivationPhoneInput) {
  const phoneNumber = formatActivationPhoneNumber({ callingCode, phone });

  await prisma.$transaction(async (tx) => {
    await tx.user.updateMany({
      where: {
        phoneNumber,
        isAnonymous: true,
        NOT: {
          id: userId,
        },
      },
      data: {
        phoneNumber: null,
        phoneCallingCode: null,
      },
    });
    await tx.user.update({
      where: { id: userId },
      data: { phoneNumber, phoneCallingCode: callingCode },
    });
  });

  return phoneNumber;
}

export async function requestActivationOTP(input: ActivationPhoneInput) {
  const phoneNumber = await setActivationPhoneNumber(input);

  await auth.api.sendPhoneNumberOTP({
    body: {
      phoneNumber,
    },
  });

  return phoneNumber;
}

export async function verifyActivationOTP({
  phoneNumber,
  otp,
  requestHeaders,
}: ActivationOTPInput) {
  try {
    await auth.api.verifyPhoneNumber({
      body: {
        phoneNumber,
        code: otp,
      },
      headers: requestHeaders,
    });
  } catch (err) {
    const domainError = translateOTPVerificationError(err);
    if (domainError) throw domainError;
    throw err;
  }
}
