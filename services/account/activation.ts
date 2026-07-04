import { auth } from '@/libraries/better-auth/server';
import { DomainError } from '@/domain/errors';
import { ActivationErrorCode } from '@/domain/errors/activation';
import { prisma } from '@/libraries/prisma';
import { isAPIError } from 'better-auth/api';
import {
  activationOTPResendAvailableAt,
  ACTIVATION_OTP_COOLDOWN_MS,
} from '@/domain/activation/cooldown';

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

export { ACTIVATION_OTP_COOLDOWN_MS };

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
    case 'PHONE_NUMBER_EXIST':
      return new DomainError(ActivationErrorCode.PHONE_ALREADY_REGISTERED);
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

export async function setActivationPhoneNumberWithClient(
  client: typeof prisma,
  { userId, callingCode, phone }: ActivationPhoneInput,
) {
  const phoneNumber = formatActivationPhoneNumber({ callingCode, phone });

  const user = await client.user.findUnique({
    where: { id: userId },
    select: { isAnonymous: true },
  });
  if (!user?.isAnonymous) throw new Error('Only anonymous users can stage an activation number');

  await client.$transaction([
    client.user.updateMany({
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
    }),
    client.user.update({
      where: { id: userId },
      data: { phoneNumber, phoneCallingCode: callingCode },
    }),
  ]);

  return phoneNumber;
}

export async function setActivationPhoneNumber(input: ActivationPhoneInput) {
  return await setActivationPhoneNumberWithClient(prisma, input);
}

export async function requestActivationOTP(input: ActivationPhoneInput) {
  const phoneNumber = await setActivationPhoneNumber(input);

  return await sendActivationOTP(phoneNumber);
}

export async function getActivationOTPResendAvailableAt(phoneNumber: string) {
  const verification = await prisma.verification.findFirst({
    where: { identifier: phoneNumber },
    orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
    select: { createdAt: true, updatedAt: true },
  });
  const requestedAt = verification?.updatedAt ?? verification?.createdAt;
  if (!requestedAt) return undefined;
  return activationOTPResendAvailableAt(requestedAt);
}

async function sendActivationOTP(phoneNumber: string) {
  const existingDeadline = await getActivationOTPResendAvailableAt(phoneNumber);
  if (existingDeadline && existingDeadline.getTime() > Date.now()) {
    return { phoneNumber, resendAvailableAt: existingDeadline, sent: false };
  }

  await auth.api.sendPhoneNumberOTP({
    body: {
      phoneNumber,
    },
  });

  return {
    phoneNumber,
    resendAvailableAt: new Date(Date.now() + ACTIVATION_OTP_COOLDOWN_MS),
    sent: true,
  };
}

export async function resendActivationOTP(phoneNumber: string) {
  return await sendActivationOTP(phoneNumber);
}

export async function requestPhoneChangeOTP(phoneNumber: string) {
  return await sendActivationOTP(phoneNumber);
}

export async function verifyPhoneChangeOTP({
  phoneNumber,
  callingCode,
  otp,
  requestHeaders,
}: ActivationOTPInput & { callingCode: string }) {
  try {
    const result = await auth.api.verifyPhoneNumber({
      body: {
        phoneNumber,
        code: otp,
        updatePhoneNumber: true,
      },
      headers: requestHeaders,
    });
    if (!result.user) throw new Error('Phone verification did not return a user');
    await prisma.user.update({
      where: { id: result.user.id },
      data: { phoneCallingCode: callingCode },
    });
    return result;
  } catch (err) {
    const domainError = translateOTPVerificationError(err);
    if (domainError) throw domainError;
    throw err;
  }
}

export async function verifyActivationOTP({
  phoneNumber,
  otp,
  requestHeaders,
}: ActivationOTPInput) {
  try {
    return await auth.api.verifyPhoneNumber({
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
