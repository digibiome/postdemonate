import { betterAuth, BetterAuthOptions } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { customSession, phoneNumber } from 'better-auth/plugins';
import { prisma } from '@/libraries/globals';
import { getTrackerDonations } from '@/services/tracking';

const options = {
  emailAndPassword: {
    enabled: true,
  },
  database: prismaAdapter(prisma, {
    provider: 'mysql',
  }),
  user: {
    deleteUser: {
      enabled: true,
    },
  },
  plugins: [
    phoneNumber({
      sendOTP: async ({ phoneNumber, code }, request) => {
        const myHeaders = new Headers();
        myHeaders.append('Content-Type', 'application/json');
        myHeaders.append(
          'Authorization',
          `Bearer ${process.env.WHATSAPP_SYSTEM_USER_ACCESS_TOKEN || ''}`,
        );
        const raw = JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: `${phoneNumber}`,
          type: 'template',
          template: {
            name: 'verification_code',
            language: {
              code: 'en',
            },
            components: [
              {
                type: 'body',
                parameters: [
                  {
                    type: 'text',
                    text: `${code}`,
                  },
                ],
              },
              {
                type: 'button',
                sub_type: 'url',
                index: '0',
                parameters: [
                  {
                    type: 'text',
                    text: `${code}`,
                  },
                ],
              },
            ],
          },
        });

        const requestOptions = {
          method: 'POST',
          headers: myHeaders,
          body: raw,
        };

        try {
          const response = await fetch(
            `https://graph.facebook.com/v22.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
            requestOptions,
          );
          const result = await response.text();
          console.log(result);
        } catch (error) {
          console.error(error);
        }
      },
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
    customSession(async (data) => {
      const tracking = await getTrackerDonations(data.user.id);
      return {
        tracking,
        ...data,
      };
    }, options),
    nextCookies(),
  ],
});
