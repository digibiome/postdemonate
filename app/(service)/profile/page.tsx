import { auth } from '@/libraries/better-auth/server';
import { ensureSession } from '@/services/account/session/server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function Profile() {
  const { user } = await ensureSession();
  // if (user.isAnonymous) redirect('/activate');
  async function signOut() {
    'use server';
    await auth.api.signOut({
      headers: await headers(),
    });
    redirect('/');
  }
  return user.isAnonymous ? (
    <p>Not logged in</p>
  ) : (
    <>
      <p>Account {user.phoneNumber}</p>
      <form action={signOut}>
        <button type="submit">Sign out</button>
      </form>
    </>
  );
}
