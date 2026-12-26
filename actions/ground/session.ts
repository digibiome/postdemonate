'use server';
import { DomainError } from '@/domain/errors';
import { AccountErrorCode } from '@/domain/errors/account';
import type { ActionState } from '@/domain/types';
import { clearAttempts, recordAttempt } from '@/services/account/attempts';
import {
  endGroundSession,
  groundMode,
  matchesCredentials,
  startGroundSession,
} from '@/services/ground/access';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';

const MAX_ATTEMPTS = 10;

export async function handleGroundSignIn(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ground = groundMode();
  if (ground.mode !== 'shared') notFound();

  // Vercel sets this header itself, so a visitor cannot choose their own address.
  const address = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  const attempts = `ground-sign-in:${address}`;
  try {
    await recordAttempt(attempts, MAX_ATTEMPTS);
  } catch (error) {
    if (error instanceof DomainError && error.code === AccountErrorCode.TOO_MANY_ATTEMPTS) {
      return {
        errorCode: 'TOO_MANY_ATTEMPTS',
        message: 'Too many attempts. Try again in 15 minutes.',
      };
    }
    throw error;
  }

  const input = {
    username: String(formData.get('username') ?? ''),
    password: String(formData.get('password') ?? ''),
  };
  if (!matchesCredentials(input, ground.credentials)) {
    console.warn(JSON.stringify({ message: 'ground sign-in refused', address }));
    return { errorCode: 'INVALID', message: 'Wrong username or password.' };
  }
  await clearAttempts(attempts);
  await startGroundSession(ground.credentials);
  redirect('/ground');
}

export async function handleGroundSignOut() {
  if (groundMode().mode === 'off') notFound();
  await endGroundSession();
  redirect('/ground');
}
