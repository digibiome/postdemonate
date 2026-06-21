import type { auth } from '@/libraries/better-auth/server';
import {
  customSessionClient,
  phoneNumberClient,
  anonymousClient,
} from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({
  plugins: [anonymousClient(), phoneNumberClient(), customSessionClient<typeof auth>()],
});
export type Session = typeof authClient.$Infer.Session;
