import { prisma } from '@/libraries/prisma';
import { sendOTP } from '@/libraries/whatsapp/client';
import { betterAuth, BetterAuthOptions } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { phoneNumber } from 'better-auth/plugins';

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
      callbackOnVerification: async ({ phoneNumber, user }, request) => {
        // Implement callback after phone number verification
      },
    }),
  ],
} satisfies BetterAuthOptions;

export const auth = betterAuth({
  ...options,
  plugins: [
    ...(options.plugins ?? []),
    // customSession(async (data) => {
    //   const tracking = await getFollowingDonations(data.user.id);
    //   return {
    //     tracking,
    //     ...data,
    //   };
    // }, options),
    nextCookies(),
  ],
});
