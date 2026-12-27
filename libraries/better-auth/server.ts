import { prisma } from '@/libraries/prisma';
import { clearAttempts, signInAttempts } from '@/services/account/attempts';
import { sendResetEmail } from '@/services/account/reset-email';
import { recordProfileUse } from '@/services/account/use';
import { betterAuth, BetterAuthOptions } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { anonymous, customSession } from 'better-auth/plugins';

const options = {
  advanced: {
    ipAddress: {
      // Vercel replaces this header, so a visitor cannot choose the address their requests count
      // against. Behind another proxy, check that this still holds the visitor's own address.
      ipAddressHeaders: ['x-forwarded-for'],
    },
  },
  emailAndPassword: {
    enabled: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: ({ user, token }) => sendResetEmail(user.email, token),
    onPasswordReset: async ({ user }) => {
      // Reset links store the user id as their value: cancel any others still open.
      await prisma.verification.deleteMany({ where: { value: user.id } });
      await clearAttempts(signInAttempts(user.email));
    },
  },
  // Reset tokens are stored hashed, so reading the database does not reveal a usable link.
  verification: { storeIdentifier: 'hashed' },
  // Accounts go through the server actions, which throttle attempts.
  disabledPaths: ['/sign-up/email', '/sign-in/email', '/request-password-reset', '/reset-password'],
  database: prismaAdapter(prisma, {
    provider: 'sqlite',
  }),
  user: {
    deleteUser: {
      enabled: true,
    },
  },
  // As long as an unused profile is kept, so that a visit is recognised until then.
  session: { expiresIn: 365 * 24 * 60 * 60 },
  // Signing in creates a session, and visiting renews it at most once a day.
  databaseHooks: {
    session: {
      create: { after: ({ userId }) => recordProfileUse(userId) },
      update: { after: ({ userId }) => recordProfileUse(userId) },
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
