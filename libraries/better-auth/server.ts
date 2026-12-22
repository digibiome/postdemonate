import { prisma } from '@/libraries/prisma';
import { sendOTP } from '@/libraries/whatsapp/client';
import { betterAuth, BetterAuthOptions } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { phoneNumber, anonymous, customSession } from 'better-auth/plugins';
import { ensureTrackerProfile } from '@/services/account/tracker/profile';

const options = {
  advanced: {
    ipAddress: {
      ipAddressHeaders: ['cf-connecting-ip'],
    },
  },
  emailAndPassword: {
    enabled: true,
  },
  database: prismaAdapter(prisma, {
    provider: 'sqlite',
  }),
  user: {
    deleteUser: {
      enabled: true,
    },
    additionalFields: {
      phoneCallingCode: {
        type: 'string',
        required: false,
      },
    },
  },
  plugins: [
    phoneNumber({
      sendOTP,
      signUpOnVerification: {
        getTempEmail: (phoneNumber) => {
          return `${phoneNumber}@postdonate.com`;
        },
        //optionally, you can also pass `getTempName` function to generate a temporary name for the user
        getTempName: (phoneNumber) => {
          return phoneNumber; //by default, it will use the phone number as the name
        },
      },
      callbackOnVerification: async ({ user }) => {
        await prisma.user.updateMany({
          where: {
            id: user.id,
            isAnonymous: true,
          },
          data: {
            isAnonymous: false,
            phoneNumberVerified: true,
          },
        });
        await ensureTrackerProfile(user.id);
      },
    }),
    anonymous({
      emailDomainName: 'postdonate.com',
      onLinkAccount: async ({ anonymousUser, newUser }) => {
        if (anonymousUser.user.id === newUser.user.id) return;

        // perform actions like moving the cart items from anonymous user to the new user
        const trackings = await prisma.tracking.findMany({
          where: {
            userId: anonymousUser.user.id,
          },
        });

        await prisma.$transaction([
          prisma.user.update({
            where: { id: newUser.user.id },
            data: { phoneCallingCode: anonymousUser.user.phoneCallingCode },
          }),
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
