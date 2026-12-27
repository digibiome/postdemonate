import { prisma } from '@/libraries/prisma';

/** Notes that a profile is in use, which keeps it from being deleted as unused. */
export async function recordProfileUse(userId: string) {
  // Not `update`: the profile may have been deleted meanwhile, which is not an error.
  await prisma.user.updateMany({ where: { id: userId }, data: { lastUsedAt: new Date() } });
}
