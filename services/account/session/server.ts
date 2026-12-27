import { auth } from '@/libraries/better-auth/server';
import { headers } from 'next/headers';

/** Finds the visitor, or creates an anonymous one. `created` means the request carried no session. */
export async function ensureSession() {
  const requestHeaders = await headers();

  // Left to `instrumentation-client.ts`: a page being rendered can renew the session but not its
  // cookie, which would then expire at its first date however often the person visits.
  const existing = await auth.api.getSession({
    headers: requestHeaders,
    query: { disableRefresh: true },
  });
  if (existing) return { user: existing.user, created: false };
  const { user } = await auth.api.signInAnonymous({ headers: requestHeaders });
  return { user, created: true };
}
