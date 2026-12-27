import { removeBrowser } from '@/components/notifications/browser';
import { authClient } from '@/libraries/better-auth/client';

/** Signs out, first stopping this browser from receiving the account's updates. */
export async function signOut() {
  try {
    await removeBrowser();
  } catch (error) {
    // Being unable to reach the push service must not keep someone signed in.
    console.error('Failed to turn off notifications before signing out', error);
  }
  await authClient.signOut();
}
