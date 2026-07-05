'use server';

import { mapOTPVerificationError } from '@/actions/account/errors';
import {
  PhoneChangeContextSchema,
  PhoneChangeOTPRequestSchema,
  PhoneRequestSchema,
} from '@/actions/account/schema';
import { mapSchemaError } from '@/actions/form';
import type { ActionResult, ActionState } from '@/domain/types';
import { auth } from '@/libraries/better-auth/server';
import {
  formatActivationPhoneNumber,
  requestPhoneChangeOTP,
  verifyPhoneChangeOTP,
} from '@/services/account/activation';
import { ensureSession } from '@/services/account/session/server';
import { updateWhatsAppNotifications } from '@/services/account/tracker/notification';
import { isAPIError } from 'better-auth/api';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

function phoneChangePath(path: string, code: string, phone: string) {
  return `${path}?${new URLSearchParams({ code, phone }).toString()}`;
}

async function requireActivatedUser() {
  const { user } = await ensureSession();
  if (user.isAnonymous) redirect('/activate?redirect=/profile');
  return user;
}

export async function handleNotificationPreference(
  _previous: ActionResult<boolean> | undefined,
  formData: FormData,
): Promise<ActionResult<boolean>> {
  const user = await requireActivatedUser();
  const enabled = formData.get('whatsappNotificationsEnabled') === 'on';
  const profile = await updateWhatsAppNotifications(user.id, enabled);
  revalidatePath('/profile');
  return {
    ok: true,
    data: profile.whatsappNotificationsEnabled,
    message: enabled ? 'WhatsApp updates enabled.' : 'WhatsApp updates paused.',
  };
}

export async function handlePhoneChangeRequest(
  _previous: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const parsed = PhoneRequestSchema.safeParse(formData);
  if (!parsed.success) return mapSchemaError(parsed.error);
  const user = await requireActivatedUser();
  const { code, phone } = parsed.data;
  const phoneNumber = formatActivationPhoneNumber({ callingCode: code, phone });
  if (phoneNumber === user.phoneNumber) {
    return { errorCode: 'PHONE_UNCHANGED', field: 'phone', message: 'Enter a new phone number.' };
  }
  await requestPhoneChangeOTP(phoneNumber);
  return { redirectTo: phoneChangePath('/profile/phone/otp', code, phone) };
}

export async function handlePhoneChangeVerification(
  _previous: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const parsed = PhoneChangeOTPRequestSchema.safeParse(formData);
  if (!parsed.success) return mapSchemaError(parsed.error);
  await requireActivatedUser();
  const { code, phone, otp } = parsed.data;
  try {
    await verifyPhoneChangeOTP({
      phoneNumber: formatActivationPhoneNumber({ callingCode: code, phone }),
      callingCode: code,
      otp,
      requestHeaders: await headers(),
    });
  } catch (error) {
    const mapped = mapOTPVerificationError(error);
    if (mapped) return mapped;
    if (isAPIError(error)) {
      return {
        errorCode: 'PHONE_CHANGE_FAILED',
        field: 'phone',
        message: 'This phone number cannot be used.',
      };
    }
    throw error;
  }
  revalidatePath('/profile');
  return { redirectTo: '/profile' };
}

export async function handlePhoneChangeResend(
  _previous: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const parsed = PhoneChangeContextSchema.safeParse(formData);
  if (!parsed.success) return mapSchemaError(parsed.error);
  await requireActivatedUser();
  const { code, phone } = parsed.data;
  const result = await requestPhoneChangeOTP(
    formatActivationPhoneNumber({ callingCode: code, phone }),
  );
  return { resendAvailableAt: result.resendAvailableAt.toISOString() };
}

export async function handleDeleteAccount(
  _previous: ActionState | undefined,
  _formData: FormData,
): Promise<ActionState> {
  void _previous;
  void _formData;
  await requireActivatedUser();
  try {
    await auth.api.deleteUser({ body: {}, headers: await headers() });
  } catch (error) {
    if (isAPIError(error)) {
      return {
        errorCode: 'ACCOUNT_DELETE_FAILED',
        message: 'Unable to delete this account. Sign out, reactivate, and try again.',
      };
    }
    throw error;
  }
  redirect('/');
}
