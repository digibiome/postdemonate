'use server';
import { describeRefusal } from '@/actions/errors';
import type { ActionResult } from '@/actions/result';
import { AccountErrorCode } from '@/domain/errors/account';
import { clearAttempts, recordAttempt } from '@/services/account/attempts';
import {
  endGroundSession,
  groundMode,
  matchesCredentials,
  startGroundSession,
} from '@/services/ground/access';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { log } from '@/system/telemetry';

const MAX_ATTEMPTS = 10;

const refusals = {
  [AccountErrorCode.TOO_MANY_ATTEMPTS]: { message: 'Too many attempts. Try again in 15 minutes.' },
};

export async function handleGroundSignIn(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const ground = groundMode();
  if (ground.mode !== 'shared') notFound();

  // Vercel sets this header itself, so a visitor cannot choose their own address.
  const address = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  const attempts = `ground-sign-in:${address}`;
  try {
    await recordAttempt(attempts, MAX_ATTEMPTS);
  } catch (error) {
    return describeRefusal(error, refusals);
  }

  const input = {
    username: String(formData.get('username') ?? ''),
    password: String(formData.get('password') ?? ''),
  };
  if (!matchesCredentials(input, ground.credentials)) {
    log.warn('ground sign-in refused', { address });
    return { ok: false, errorCode: 'INVALID', message: 'Wrong username or password.' };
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
