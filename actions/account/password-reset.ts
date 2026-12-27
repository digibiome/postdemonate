'use server';
import { RequestResetSchema, ResetPasswordSchema } from '@/actions/account/schema';
import { describeRefusal } from '@/actions/errors';
import { mapSchemaError } from '@/actions/form';
import type { ActionResult } from '@/actions/result';
import { AccountErrorCode } from '@/domain/errors/account';
import { MIN_STAFF_PASSWORD_LENGTH } from '@/domain/profile';
import { checkResetRequest, resetPassword, sendResetLink } from '@/services/account/password-reset';
import { after } from 'next/server';

const refusals = {
  [AccountErrorCode.EMAIL_UNAVAILABLE]: {
    message: 'We can’t send email right now. Try again later.',
  },
  [AccountErrorCode.TOO_MANY_ATTEMPTS]: { message: 'Too many requests. Try again in 15 minutes.' },
  [AccountErrorCode.INVALID_RESET_LINK]: {
    message: 'This link has expired or was already used.',
  },
  [AccountErrorCode.STAFF_PASSWORD_TOO_SHORT]: {
    field: 'password',
    message: `Staff passwords need at least ${MIN_STAFF_PASSWORD_LENGTH} characters.`,
  },
};

export async function handleRequestReset(
  _previous: ActionResult<string> | undefined,
  formData: FormData,
): Promise<ActionResult<string>> {
  const parsed = RequestResetSchema.safeParse(formData);
  if (!parsed.success) return mapSchemaError(parsed.error);
  const { email } = parsed.data;
  try {
    await checkResetRequest(email);
  } catch (error) {
    return describeRefusal(error, refusals);
  }
  // Runs after the response, so its timing does not reveal whether the account exists.
  after(() => sendResetLink(email));
  return { ok: true, data: email };
}

export async function handleResetPassword(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = ResetPasswordSchema.safeParse(formData);
  if (!parsed.success) return mapSchemaError(parsed.error);
  try {
    await resetPassword(parsed.data.token, parsed.data.password);
  } catch (error) {
    return describeRefusal(error, refusals);
  }
  return { ok: true, data: null };
}
