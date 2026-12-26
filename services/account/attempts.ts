import { randomUUID } from 'node:crypto';
import { DomainError } from '@/domain/errors';
import { AccountErrorCode } from '@/domain/errors/account';
import { prisma } from '@/libraries/prisma';

/** Matches the "Try again in 15 minutes" message shown to the person. */
const ATTEMPT_WINDOW_MS = 15 * 60_000;

export const signInAttempts = (email: string) => `sign-in-failure:${email}`;

/** Counts an attempt, and refuses it once `max` have been made in the last 15 minutes. */
export async function recordAttempt(identifier: string, max: number) {
  const now = Date.now();
  await prisma.verification.deleteMany({
    where: { identifier, expiresAt: { lte: new Date(now) } },
  });
  // Count this attempt before acting on it, so parallel attempts cannot slip through.
  const { id } = await prisma.verification.create({
    data: {
      id: randomUUID(),
      identifier,
      value: '',
      createdAt: new Date(now),
      expiresAt: new Date(now + ATTEMPT_WINDOW_MS),
    },
  });
  const attempts = await prisma.verification.count({ where: { identifier } });
  if (attempts > max) {
    // A refused attempt must not extend the wait, or anyone could block an address for good.
    await prisma.verification.deleteMany({ where: { id } });
    throw new DomainError(AccountErrorCode.TOO_MANY_ATTEMPTS);
  }
}

export async function clearAttempts(identifier: string) {
  await prisma.verification.deleteMany({ where: { identifier } });
}
