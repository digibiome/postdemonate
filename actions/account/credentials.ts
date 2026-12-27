'use server';
import { CreateAccountSchema, finalRedirectPath, SignInSchema } from '@/actions/account/schema';
import { describeRefusal } from '@/actions/errors';
import { mapSchemaError } from '@/actions/form';
import type { ActionResult, Redirection } from '@/actions/result';
import { AccountErrorCode } from '@/domain/errors/account';
import { addCredentials, createAccount, hasPassword, signIn } from '@/services/account/credentials';
import { ensureSession } from '@/services/account/session/server';
import { headers } from 'next/headers';

const refusals = {
  [AccountErrorCode.EMAIL_TAKEN]: {
    field: 'email',
    message: 'This email already has an account. Sign in instead.',
  },
  [AccountErrorCode.INVALID_CREDENTIALS]: { message: 'The email or password is incorrect.' },
  [AccountErrorCode.TOO_MANY_ATTEMPTS]: { message: 'Too many attempts. Try again in 15 minutes.' },
};

export async function handleCreateAccount(
  _previous: ActionResult<Redirection> | undefined,
  formData: FormData,
): Promise<ActionResult<Redirection>> {
  const parsed = CreateAccountSchema.safeParse(formData);
  if (!parsed.success) return mapSchemaError(parsed.error);
  const { redirect, ...credentials } = parsed.data;
  const { user } = await ensureSession();
  try {
    if (user.isAnonymous) await createAccount(credentials, await headers());
    else if (await hasPassword(user.id)) return { ok: true, data: { redirectTo: '/profile' } };
    else await addCredentials(user.id, credentials);
  } catch (error) {
    return describeRefusal(error, refusals);
  }
  return { ok: true, data: { redirectTo: finalRedirectPath(redirect) } };
}

export async function handleSignIn(
  _previous: ActionResult<Redirection> | undefined,
  formData: FormData,
): Promise<ActionResult<Redirection>> {
  const parsed = SignInSchema.safeParse(formData);
  if (!parsed.success) return mapSchemaError(parsed.error);
  const { redirect, ...credentials } = parsed.data;
  try {
    await signIn(credentials, await headers());
  } catch (error) {
    return describeRefusal(error, refusals);
  }
  return { ok: true, data: { redirectTo: finalRedirectPath(redirect) } };
}
