import { prisma } from '@/libraries/prisma';

/** Carries an anonymous browser's followed donations and notifications into an account. */
export async function mergeAnonymousProfile(anonymousId: string, accountId: string) {
  if (anonymousId === accountId) return;

  const trackings = await prisma.tracking.findMany({ where: { userId: anonymousId } });
  await prisma.$transaction([
    ...trackings.map(({ donationTag, timezone }) =>
      prisma.tracking.upsert({
        where: { tracker: { userId: accountId, donationTag } },
        update: {},
        create: { userId: accountId, donationTag, timezone },
      }),
    ),
    prisma.pushSubscription.updateMany({
      where: { userId: anonymousId },
      data: { userId: accountId },
    }),
    prisma.tracking.deleteMany({ where: { userId: anonymousId } }),
  ]);
}
