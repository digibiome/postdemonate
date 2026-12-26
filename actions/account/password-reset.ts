'use server';
import { RequestResetSchema, ResetPasswordSchema } from '@/actions/account/schema';
import { mapSchemaError } from '@/actions/form';
import { DomainError } from '@/domain/errors';
import { AccountErrorCode } from '@/domain/errors/account';
import type { ActionResult } from '@/domain/types';
import { checkResetRequest, resetPassword, sendResetLink } from '@/services/account/password-reset';
import { after } from 'next/server';

const messages: Partial<Record<PropertyKey, string>> = {
  [AccountErrorCode.EMAIL_UNAVAILABLE]: 'We can’t send email right now. Try again later.',
  [AccountErrorCode.TOO_MANY_ATTEMPTS]: 'Too many requests. Try again in 15 minutes.',
  [AccountErrorCode.INVALID_RESET_LINK]: 'This link has expired or was already used.',
};

function mapResetError(error: unknown) {
  const message = error instanceof DomainError ? messages[error.code] : undefined;
  if (!message) throw error;
  return { ok: false as const, errorCode: (error as DomainError<PropertyKey>).code, message };
}

export async function handleRequestReset(
  _previous: ActionResult<string> | undefined,
  formData: FormData,
): Promise<ActionResult<string>> {
  const parsed = RequestResetSchema.safeParse(formData);
  if (!parsed.success) return { ok: false, ...mapSchemaError(parsed.error) };
  const { email } = parsed.data;
  try {
    await checkResetRequest(email);
  } catch (error) {
    return mapResetError(error);
  }
  // Runs after the response, so its timing does not reveal whether the account exists.
  after(() => sendResetLink(email));
  return { ok: true, data: email };
}

export async function handleResetPassword(
  _previous: ActionResult<null> | undefined,
  formData: FormData,
): Promise<ActionResult<null>> {
  const parsed = ResetPasswordSchema.safeParse(formData);
  if (!parsed.success) return { ok: false, ...mapSchemaError(parsed.error) };
  try {
    await resetPassword(parsed.data.token, parsed.data.password);
  } catch (error) {
    return mapResetError(error);
  }
  return { ok: true, data: null };
}
