import { auth } from '@/libraries/better-auth/server';
import { headers } from 'next/headers';

export async function ensureSession() {
  const requestHeaders = await headers();

  return (
    (await auth.api.getSession({
      headers: requestHeaders,
    })) ??
    (await auth.api.signInAnonymous({
      headers: requestHeaders,
    }))
  );
}
