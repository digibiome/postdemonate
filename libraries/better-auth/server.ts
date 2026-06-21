import { prisma } from '@/libraries/prisma';
import { sendOTP } from '@/libraries/whatsapp/client';
import { betterAuth, BetterAuthOptions } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { phoneNumber, anonymous, customSession } from 'better-auth/plugins';

const options = {
  emailAndPassword: {
    enabled: true,
  },
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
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
          return `${phoneNumber}@donaid.com`;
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
      },
    }),
    anonymous({
      emailDomainName: 'donaid.com',
      onLinkAccount: async ({ anonymousUser, newUser }) => {
        if (anonymousUser.user.id === newUser.user.id) return;

        // perform actions like moving the cart items from anonymous user to the new user
        await prisma.$transaction(async (tx) => {
          await tx.user.update({
            where: { id: newUser.user.id },
            data: { phoneCallingCode: anonymousUser.user.phoneCallingCode },
          });
          const trackings = await tx.tracking.findMany({
            where: {
              userId: anonymousUser.user.id,
            },
          });

          for (const tracking of trackings) {
            await tx.tracking.upsert({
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
            });
          }

          await tx.tracking.deleteMany({
            where: {
              userId: anonymousUser.user.id,
            },
          });
        });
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
