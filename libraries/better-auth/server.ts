import { prisma } from '@/libraries/prisma';
import { betterAuth, BetterAuthOptions } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { anonymous, customSession } from 'better-auth/plugins';

/** What the application does when something happens to an account. See `services/account/auth.ts`. */
type AccountRules = {
  sendResetEmail: (email: string, token: string) => Promise<void>;
  onPasswordReset: (user: { id: string; email: string }) => Promise<void>;
  /** Someone signed in, or visited. */
  onProfileUse: (userId: string) => Promise<void>;
  /** An anonymous visitor created an account or signed in to one. */
  onAnonymousLinked: (anonymousId: string, accountId: string) => Promise<void>;
};

const createOptions = (rules: AccountRules) =>
  ({
    advanced: {
      ipAddress: {
        // Vercel replaces this header, so a visitor cannot choose the address their requests
        // count against. Behind another proxy, check that it still holds the visitor's address.
        ipAddressHeaders: ['x-forwarded-for'],
      },
    },
    emailAndPassword: {
      enabled: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, token }) => rules.sendResetEmail(user.email, token),
      onPasswordReset: ({ user }) => rules.onPasswordReset(user),
    },
    // Reset tokens are stored hashed, so reading the database does not reveal a usable link.
    verification: { storeIdentifier: 'hashed' },
    // Accounts go through the server actions, which throttle attempts.
    disabledPaths: [
      '/sign-up/email',
      '/sign-in/email',
      '/request-password-reset',
      '/reset-password',
    ],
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
        create: { after: ({ userId }) => rules.onProfileUse(userId) },
        update: { after: ({ userId }) => rules.onProfileUse(userId) },
      },
    },
    plugins: [
      anonymous({
        emailDomainName: 'postdonate.com',
        onLinkAccount: async ({ anonymousUser, newUser }) =>
          await rules.onAnonymousLinked(anonymousUser.user.id, newUser.user.id),
      }),
    ],
  }) satisfies BetterAuthOptions;

export function createAuth(rules: AccountRules) {
  const options = createOptions(rules);
  return betterAuth({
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
}

export type Auth = ReturnType<typeof createAuth>;
