'use server';
import { mapOTPVerificationError } from '@/actions/account/errors';
import {
  ActivationContextSchema,
  OTPRequestSchema,
  PhoneRequestSchema,
} from '@/actions/account/schema';
import { mapSchemaError } from '@/actions/form';
import { activationPath, finalRedirectPath } from '@/components/activate/utilities';
import { ActionState } from '@/domain/types';
import {
  requestActivationOTP,
  resendActivationOTP,
  verifyActivationOTP,
} from '@/services/account/activation';
import { ensureSession } from '@/services/account/session/server';
import { followDonation } from '@/services/tracking/follow';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export async function handlePhoneActivation(
  prevState: ActionState | undefined,
  formData: FormData,
) {
  const result = PhoneRequestSchema.safeParse(formData);
  if (!result.success) return mapSchemaError(result.error);
  const data = result.data;
  const { user } = await ensureSession();
  if (!user.isAnonymous) redirect('/profile/phone');
  await requestActivationOTP({
    userId: user.id,
    callingCode: data.code,
    phone: data.phone,
  });
  return {
    redirectTo: activationPath('/activate/otp', {
      redirect: data.redirect,
      followTag: data.followTag,
    }),
  };
}
export async function handlePhoneChange(prevState: ActionState | undefined, formData: FormData) {
  const result = ActivationContextSchema.safeParse(formData);
  if (!result.success) return mapSchemaError(result.error);
  const data = result.data;
  return {
    redirectTo: activationPath('/activate', {
      redirect: data.redirect,
      followTag: data.followTag,
    }),
  };
}
export async function handleOTPVerification(
  prevState: ActionState | undefined,
  formData: FormData,
) {
  const result = OTPRequestSchema.safeParse(formData);
  if (!result.success) return mapSchemaError(result.error);
  const data = result.data;
  const { user } = await ensureSession();
  const address = activationPath('/activate', {
    redirect: data.redirect,
    followTag: data.followTag,
  });

  if (!user.phoneNumber || !user.phoneCallingCode) {
    redirect(address);
  }
  try {
    await verifyActivationOTP({
      phoneNumber: user.phoneNumber,
      otp: data.otp,
      requestHeaders: await headers(),
    });
  } catch (err) {
    const actionError = mapOTPVerificationError(err);
    if (!actionError) throw err;

    return actionError;
  }

  if (data.followTag) {
    await followDonation({
      userId: user.id,
      donationTag: data.followTag,
      timezone: data.timezone,
    });
  }

  return { redirectTo: finalRedirectPath(data.redirect, Boolean(data.followTag)) };
}

export async function handleOTPResend(prevState: ActionState | undefined, formData: FormData) {
  const result = ActivationContextSchema.safeParse(formData);
  if (!result.success) return mapSchemaError(result.error);
  const { user } = await ensureSession();
  if (!user.phoneNumber) {
    return { redirectTo: activationPath('/activate', result.data) };
  }

  const resend = await resendActivationOTP(user.phoneNumber);
  return { resendAvailableAt: resend.resendAvailableAt.toISOString() };
}
