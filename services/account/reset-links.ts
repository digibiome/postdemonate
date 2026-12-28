import { prisma } from '@/libraries/prisma';
import { clearAttempts, signInAttempts } from '@/services/account/attempts';

/**
 * Runs once a password is reset: cancels other emailed links, and lets the person sign in again.
 * The reset link reached them by email, so it also confirms the address.
 */
export async function endOpenResets({ id, email }: { id: string; email: string }) {
  await prisma.user.updateMany({ where: { id }, data: { emailVerified: true } });
  // Reset and confirmation links store the user id as their value.
  await prisma.verification.deleteMany({ where: { value: id } });
  await clearAttempts(signInAttempts(email));
}
