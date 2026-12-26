import { randomUUID } from 'node:crypto';
import { DomainError } from '@/domain/errors';
import { AccountErrorCode } from '@/domain/errors/account';
import { auth } from '@/libraries/better-auth/server';
import { prisma } from '@/libraries/prisma';
import { ensureTrackerProfile } from '@/services/account/tracker/profile';
import { isAPIError } from 'better-auth/api';

type Credentials = { email: string; password: string };

const MAX_FAILED_SIGN_INS = 10;
const FAILED_SIGN_IN_WINDOW_MS = 15 * 60_000;

function apiErrorCode(error: unknown) {
  if (!isAPIError(error)) return undefined;
  return (error as { body?: { code?: string } }).body?.code;
}

export async function hasPassword(userId: string) {
  const account = await prisma.account.findFirst({
    where: { userId, providerId: 'credential' },
    select: { id: true },
  });
  return account !== null;
}

/** Creates an account; Better Auth's link hook moves the anonymous browser's list into it. */
export async function createAccount({ email, password }: Credentials, requestHeaders: Headers) {
  try {
    const { user } = await auth.api.signUpEmail({
      body: { name: email, email, password },
      headers: requestHeaders,
    });
    await ensureTrackerProfile(user.id);
  } catch (error) {
    if (apiErrorCode(error)?.startsWith('USER_ALREADY_EXISTS')) {
      throw new DomainError(AccountErrorCode.EMAIL_TAKEN);
    }
    throw error;
  }
}

/** Gives a signed-in account from the phone activation era an email and password. */
export async function addCredentials(userId: string, { email, password }: Credentials) {
  const taken = await prisma.user.findFirst({
    where: { email, NOT: { id: userId } },
    select: { id: true },
  });
  if (taken) throw new DomainError(AccountErrorCode.EMAIL_TAKEN);

  const { password: hasher } = await auth.$context;
  const hash = await hasher.hash(password);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { email, name: email, emailVerified: false },
    }),
    prisma.account.create({
      data: {
        id: randomUUID(),
        accountId: userId,
        providerId: 'credential',
        userId,
        password: hash,
      },
    }),
  ]);
}

/** Signs in, allowing a limited number of wrong passwords per email address. */
export async function signIn({ email, password }: Credentials, requestHeaders: Headers) {
  const identifier = `sign-in-failure:${email}`;
  const now = Date.now();
  await prisma.verification.deleteMany({
    where: { identifier, expiresAt: { lte: new Date(now) } },
  });
  // Count this attempt before checking the password, so parallel guesses cannot slip through.
  await prisma.verification.create({
    data: {
      id: randomUUID(),
      identifier,
      value: '',
      createdAt: new Date(now),
      expiresAt: new Date(now + FAILED_SIGN_IN_WINDOW_MS),
    },
  });
  const attempts = await prisma.verification.count({ where: { identifier } });
  if (attempts > MAX_FAILED_SIGN_INS) throw new DomainError(AccountErrorCode.TOO_MANY_ATTEMPTS);

  try {
    await auth.api.signInEmail({ body: { email, password }, headers: requestHeaders });
  } catch (error) {
    if (apiErrorCode(error) === 'INVALID_EMAIL_OR_PASSWORD') {
      throw new DomainError(AccountErrorCode.INVALID_CREDENTIALS);
    }
    throw error;
  }
  await prisma.verification.deleteMany({ where: { identifier } });
}
