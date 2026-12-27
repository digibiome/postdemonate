'use server';
import { ConfirmEmailSchema } from '@/actions/account/schema';
import { describeRefusal } from '@/actions/errors';
import { mapSchemaError } from '@/actions/form';
import type { ActionResult } from '@/actions/result';
import { AccountErrorCode } from '@/domain/errors/account';
import { confirmEmail, sendConfirmationLink } from '@/services/account/confirmation';
import { ensureSession, visitorAddress } from '@/services/account/session/server';

const refusals = {
  [AccountErrorCode.EMAIL_UNAVAILABLE]: {
    message: 'We can’t send email right now. Try again later.',
  },
  [AccountErrorCode.TOO_MANY_ATTEMPTS]: { message: 'Too many requests. Try again in 15 minutes.' },
  [AccountErrorCode.INVALID_CONFIRMATION_LINK]: { message: 'This link has expired.' },
};

export async function handleSendConfirmation(
  _previous: ActionResult | undefined,
  _formData: FormData,
): Promise<ActionResult> {
  void _previous;
  void _formData;
  const { user } = await ensureSession();
  try {
    await sendConfirmationLink(user.id, await visitorAddress());
  } catch (error) {
    return describeRefusal(error, refusals);
  }
  return { ok: true, data: null };
}

export async function handleConfirmEmail(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = ConfirmEmailSchema.safeParse(formData);
  if (!parsed.success) return mapSchemaError(parsed.error);
  try {
    await confirmEmail(parsed.data.token);
  } catch (error) {
    return describeRefusal(error, refusals);
  }
  return { ok: true, data: null };
}
