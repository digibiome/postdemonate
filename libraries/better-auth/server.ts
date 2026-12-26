import { prisma } from '@/libraries/prisma';
import { betterAuth, BetterAuthOptions } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { anonymous, customSession } from 'better-auth/plugins';

const options = {
  advanced: {
    ipAddress: {
      ipAddressHeaders: ['cf-connecting-ip'],
    },
  },
  emailAndPassword: {
    enabled: true,
  },
  // Accounts go through the server actions, which throttle sign-in attempts.
  disabledPaths: ['/sign-up/email', '/sign-in/email'],
  database: prismaAdapter(prisma, {
    provider: 'sqlite',
  }),
  user: {
    deleteUser: {
      enabled: true,
    },
  },
  plugins: [
    anonymous({
      emailDomainName: 'postdonate.com',
      onLinkAccount: async ({ anonymousUser, newUser }) => {
        if (anonymousUser.user.id === newUser.user.id) return;

        // Carry the browser's followed donations and notifications into the account.
        const trackings = await prisma.tracking.findMany({
          where: {
            userId: anonymousUser.user.id,
          },
        });

        await prisma.$transaction([
          ...trackings.map((tracking) =>
            prisma.tracking.upsert({
              where: {
                tracker: {
                  userId: newUser.user.id,
                  donationTag: tracking.donationTag,
                },
              },
              update: {},
              create: {
                userId: newUser.user.id,
                donationTag: tracking.donationTag,
                timezone: tracking.timezone,
              },
            }),
          ),
          prisma.pushSubscription.updateMany({
            where: { userId: anonymousUser.user.id },
            data: { userId: newUser.user.id },
          }),
          prisma.tracking.deleteMany({
            where: {
              userId: anonymousUser.user.id,
            },
          }),
        ]);
      },
    }),
  ],
} satisfies BetterAuthOptions;

export const auth = betterAuth({
  ...options,
  plugins: [
    ...(options.plugins ?? []),
    customSession(
      async ({ user, session }) => ({
        user,
        session,
      }),
      options,
    ),
    nextCookies(),
  ],
});
