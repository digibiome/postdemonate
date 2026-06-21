'use server';
import { mapOTPVerificationError } from '@/actions/account/errors';
import { OTPRequestSchema, PhoneRequestSchema } from '@/actions/account/schema';
import { mapSchemaError } from '@/actions/form';
import { activationPath, finalRedirectPath } from '@/components/activate/utilities';
import { ActionState } from '@/domain/types';
import {
  requestActivationOTP,
  setActivationPhoneNumber,
  verifyActivationOTP,
} from '@/services/account/activation';
import { ensureSession } from '@/services/account/session/server';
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
  await requestActivationOTP({
    userId: user.id,
    callingCode: data.code,
    phone: data.phone,
  });
  return { redirectTo: activationPath('/activate/otp', data.redirect) };
}
export async function handlePhoneChange(prevState: ActionState | undefined, formData: FormData) {
  const result = PhoneRequestSchema.safeParse(formData);
  if (!result.success) return mapSchemaError(result.error);
  const data = result.data;
  const { user } = await ensureSession();

  await setActivationPhoneNumber({
    userId: user.id,
    callingCode: data.code,
    phone: data.phone,
  });
  return { redirectTo: activationPath('/activate', data.redirect) };
}
export async function handleOTPVerification(
  prevState: ActionState | undefined,
  formData: FormData,
) {
  const result = OTPRequestSchema.safeParse(formData);
  if (!result.success) return mapSchemaError(result.error);
  const data = result.data;
  const { user } = await ensureSession();
  const address = activationPath('/activate', data.redirect);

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

  return { redirectTo: finalRedirectPath(data.redirect) };
}
