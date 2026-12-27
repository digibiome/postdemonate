import { prisma } from '@/libraries/prisma';
import { clearAttempts, signInAttempts } from '@/services/account/attempts';

/** Runs once a password is reset: cancels other reset links, and lets the person sign in again. */
export async function endOpenResets({ id, email }: { id: string; email: string }) {
  // Reset links store the user id as their value.
  await prisma.verification.deleteMany({ where: { value: id } });
  await clearAttempts(signInAttempts(email));
}
