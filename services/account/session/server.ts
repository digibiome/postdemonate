import { auth } from '@/libraries/better-auth/server';
import { headers } from 'next/headers';

/** Finds the visitor, or creates an anonymous one. `created` means the request carried no session. */
export async function ensureSession() {
  const requestHeaders = await headers();

  const existing = await auth.api.getSession({ headers: requestHeaders });
  if (existing) return { user: existing.user, created: false };
  const { user } = await auth.api.signInAnonymous({ headers: requestHeaders });
  return { user, created: true };
}
