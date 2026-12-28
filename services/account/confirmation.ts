import { randomBytes } from 'node:crypto';
import { DomainError } from '@/domain/errors';
import { AccountErrorCode } from '@/domain/errors/account';
import { prisma } from '@/libraries/prisma';
import { canSendEmail } from '@/libraries/resend/client';
import { recordAttempt } from '@/services/account/attempts';
import { auth } from '@/services/account/auth';
import { sendLinkEmail } from '@/services/account/link-email';

const LINK_LIFETIME_MS = 24 * 60 * 60_000;
const MAX_LINKS_PER_EMAIL = 3;
/** Anyone can sign up with someone else's address, so one visitor cannot email many of them. */
const MAX_LINKS_PER_VISITOR = 20;

const linkIdentifier = (token: string) => `confirm-email:${token}`;

/** Emails a link that confirms the account's address. Does nothing if it is already confirmed. */
export async function sendConfirmationLink(userId: string, visitorAddress: string | null) {
  if (!canSendEmail()) throw new DomainError(AccountErrorCode.EMAIL_UNAVAILABLE);
  // Anonymous and phone-only users have placeholder addresses that nobody reads.
  const user = await prisma.user.findFirst({
    where: { id: userId, emailVerified: false, accounts: { some: { providerId: 'credential' } } },
    select: { email: true },
  });
  if (!user) return;
  await recordAttempt(`confirm-request:${user.email}`, MAX_LINKS_PER_EMAIL);
  if (visitorAddress) {
    await recordAttempt(`confirm-visitor:${visitorAddress}`, MAX_LINKS_PER_VISITOR);
  }

  const token = randomBytes(24).toString('base64url');
  const { internalAdapter } = await auth.$context;
  // Stored hashed, like reset links, and with the user id as the value.
  await internalAdapter.createVerificationValue({
    identifier: linkIdentifier(token),
    value: userId,
    expiresAt: new Date(Date.now() + LINK_LIFETIME_MS),
  });
  await sendLinkEmail(user.email, {
    subject: 'Confirm your email address for Postdonate',
    intro: 'Someone created a Postdonate account with this email address.',
    action: 'Confirm your email address',
    path: '/confirm-email',
    token,
    note: 'The link works for 24 hours. If this was not you, ignore this email and the address stays unconfirmed.',
  });
}

/** For a new account, which works without the email: the profile page offers another link. */
export async function welcomeAccount(userId: string, visitorAddress: string | null) {
  try {
    await sendConfirmationLink(userId, visitorAddress);
  } catch (error) {
    if (!(error instanceof DomainError)) throw error;
  }
}

async function findLinkedUser(token: string) {
  const { internalAdapter } = await auth.$context;
  const verification = await internalAdapter.findVerificationValue(linkIdentifier(token));
  if (!verification || verification.expiresAt <= new Date()) return null;
  return await prisma.user.findUnique({
    where: { id: verification.value },
    select: { id: true, email: true, emailVerified: true },
  });
}

export async function readConfirmationLink(token: string) {
  const user = await findLinkedUser(token);
  return user && { email: user.email, confirmed: user.emailVerified };
}

/** The link keeps working until it expires, so pressing it twice is not an error. */
export async function confirmEmail(token: string) {
  const user = await findLinkedUser(token);
  if (!user) throw new DomainError(AccountErrorCode.INVALID_CONFIRMATION_LINK);
  await prisma.user.updateMany({ where: { id: user.id }, data: { emailVerified: true } });
}
