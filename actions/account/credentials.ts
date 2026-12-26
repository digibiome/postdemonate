'use server';
import { CreateAccountSchema, SignInSchema } from '@/actions/account/schema';
import { mapSchemaError } from '@/actions/form';
import { finalRedirectPath } from '@/components/activate/utilities';
import { DomainError } from '@/domain/errors';
import { AccountErrorCode } from '@/domain/errors/account';
import type { ActionError, ActionState } from '@/domain/types';
import { addCredentials, createAccount, hasPassword, signIn } from '@/services/account/credentials';
import { ensureSession } from '@/services/account/session/server';
import { headers } from 'next/headers';

function mapAccountError(error: unknown): ActionError {
  if (error instanceof DomainError) {
    switch (error.code) {
      case AccountErrorCode.EMAIL_TAKEN:
        return {
          errorCode: error.code,
          field: 'email',
          message: 'This email already has an account. Sign in instead.',
        };
      case AccountErrorCode.INVALID_CREDENTIALS:
        return { errorCode: error.code, message: 'The email or password is incorrect.' };
      case AccountErrorCode.TOO_MANY_ATTEMPTS:
        return { errorCode: error.code, message: 'Too many attempts. Try again in 15 minutes.' };
    }
  }
  throw error;
}

export async function handleCreateAccount(
  _previous: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const parsed = CreateAccountSchema.safeParse(formData);
  if (!parsed.success) return mapSchemaError(parsed.error);
  const { redirect, ...credentials } = parsed.data;
  const { user } = await ensureSession();
  try {
    if (user.isAnonymous) await createAccount(credentials, await headers());
    else if (await hasPassword(user.id)) return { redirectTo: '/profile' };
    else await addCredentials(user.id, credentials);
  } catch (error) {
    return mapAccountError(error);
  }
  return { redirectTo: finalRedirectPath(redirect) };
}

export async function handleSignIn(
  _previous: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const parsed = SignInSchema.safeParse(formData);
  if (!parsed.success) return mapSchemaError(parsed.error);
  const { redirect, ...credentials } = parsed.data;
  try {
    await signIn(credentials, await headers());
  } catch (error) {
    return mapAccountError(error);
  }
  return { redirectTo: finalRedirectPath(redirect) };
}
