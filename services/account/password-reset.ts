import { DomainError } from '@/domain/errors';
import { AccountErrorCode } from '@/domain/errors/account';
import { MIN_STAFF_PASSWORD_LENGTH } from '@/domain/profile';
import { auth } from '@/services/account/auth';
import { prisma } from '@/libraries/prisma';
import { canSendEmail } from '@/libraries/resend/client';
import { recordAttempt } from '@/services/account/attempts';
import { isStaff } from '@/services/account/staff';
import { isAPIError } from 'better-auth/api';

const MAX_RESET_REQUESTS = 3;

/** Refuses a request that cannot be served. Says nothing about whether the account exists. */
export async function checkResetRequest(email: string) {
  if (!canSendEmail()) throw new DomainError(AccountErrorCode.EMAIL_UNAVAILABLE);
  await recordAttempt(`reset-request:${email}`, MAX_RESET_REQUESTS);
}

/** Emails a reset link if the address belongs to an account with a password. */
export async function sendResetLink(email: string) {
  // Anonymous and phone-only users have placeholder addresses that nobody reads.
  const account = await prisma.account.findFirst({
    where: { providerId: 'credential', user: { email } },
    select: { id: true },
  });
  if (account) await auth.api.requestPasswordReset({ body: { email } });
}

export async function isResetTokenValid(token: string) {
  const { internalAdapter } = await auth.$context;
  const verification = await internalAdapter.findVerificationValue(`reset-password:${token}`);
  return Boolean(verification && verification.expiresAt > new Date());
}

/** Checked before the link is used up, so that the person can try a longer password with it. */
async function checkStaffPassword(token: string, password: string) {
  if (password.length >= MIN_STAFF_PASSWORD_LENGTH) return;
  const { internalAdapter } = await auth.$context;
  const verification = await internalAdapter.findVerificationValue(`reset-password:${token}`);
  if (verification && (await isStaff(verification.value))) {
    throw new DomainError(AccountErrorCode.STAFF_PASSWORD_TOO_SHORT);
  }
}

/** Sets the new password, which also signs the account out everywhere. */
export async function resetPassword(token: string, password: string) {
  await checkStaffPassword(token, password);
  try {
    await auth.api.resetPassword({ body: { token, newPassword: password } });
  } catch (error) {
    if (
      isAPIError(error) &&
      (error as { body?: { code?: string } }).body?.code === 'INVALID_TOKEN'
    ) {
      throw new DomainError(AccountErrorCode.INVALID_RESET_LINK);
    }
    throw error;
  }
}
