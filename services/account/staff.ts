import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '@/database/resources/client';
import { inTransaction, prisma } from '@/libraries/prisma';
import { ensureTrackerProfile } from '@/services/account/tracker/profile';

/** Read from the database every time, so that removing someone takes effect at once. */
export async function isStaff(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isStaff: true } });
  return user?.isStaff ?? false;
}

/**
 * Gives an email address staff access, creating its account if needed. Sign-up does not check who
 * owns an address, so whoever registered it first may not be its owner. The account therefore
 * loses its password, sessions, devices and reset links, and only a new link sent to that address opens it.
 */
export async function addStaff(email: string, client: PrismaClient = prisma) {
  return await inTransaction(client, async (tx) => {
    const now = new Date();
    const existing = await tx.user.findUnique({ where: { email } });
    if (existing?.isStaff) return 'unchanged';

    const { id } = await tx.user.upsert({
      where: { email },
      update: { isStaff: true },
      create: {
        id: randomUUID(),
        name: email,
        email,
        emailVerified: false,
        isAnonymous: false,
        isStaff: true,
        createdAt: now,
        updatedAt: now,
      },
    });
    await tx.account.deleteMany({ where: { userId: id } });
    await tx.session.deleteMany({ where: { userId: id } });
    await tx.pushSubscription.deleteMany({ where: { userId: id } });
    // Reset links store the user id as their value.
    await tx.verification.deleteMany({ where: { value: id } });
    // A sign-in method without a password: nobody can sign in, but a reset link can be sent.
    await tx.account.create({
      data: { id: randomUUID(), accountId: id, providerId: 'credential', userId: id },
    });
    await ensureTrackerProfile(id, tx);
    return existing ? 'promoted' : 'created';
  });
}

/** Takes staff access away. The person keeps an ordinary account. */
export async function removeStaff(email: string, client: PrismaClient = prisma) {
  const { count } = await client.user.updateMany({
    where: { email, isStaff: true },
    // Staff are kept however long ago they signed in, so the year of disuse starts now.
    data: { isStaff: false, lastUsedAt: new Date() },
  });
  return count > 0;
}

export async function listStaff(client: PrismaClient = prisma) {
  const staff = await client.user.findMany({
    where: { isStaff: true },
    orderBy: { email: 'asc' },
    select: {
      email: true,
      lastUsedAt: true,
      accounts: { where: { password: { not: null } }, select: { id: true } },
    },
  });
  return staff.map(({ email, lastUsedAt, accounts }) => ({
    email,
    lastUsedAt,
    hasPassword: accounts.length > 0,
  }));
}
