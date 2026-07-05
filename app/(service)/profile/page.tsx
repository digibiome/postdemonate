import NotificationForm from '@/components/profile/notification-form';
import { auth } from '@/libraries/better-auth/server';
import { prisma } from '@/libraries/prisma';
import { ensureSession } from '@/services/account/session/server';
import { ensureTrackerProfile } from '@/services/account/tracker/profile';
import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';

export default async function Profile() {
  const { user } = await ensureSession();
  if (user.isAnonymous) redirect('/activate?redirect=/profile');
  const [profile, followedDonations] = await Promise.all([
    ensureTrackerProfile(user.id),
    prisma.tracking.count({ where: { userId: user.id } }),
  ]);

  async function signOut() {
    'use server';
    await auth.api.signOut({ headers: await headers() });
    redirect('/');
  }

  return (
    <main>
      <header>
        <h1>Profile</h1>
      </header>
      <dl>
        <dt>WhatsApp number</dt>
        <dd>{user.phoneNumber}</dd>
        <dt>Status</dt>
        <dd>{user.phoneNumberVerified ? 'Verified' : 'Not verified'}</dd>
        <dt>Followed donations</dt>
        <dd>{followedDonations}</dd>
      </dl>
      <nav aria-label="Profile actions">
        <ul>
          <li>
            <Link href="/donations">View followed donations</Link>
          </li>
          <li>
            <Link href="/profile/phone">Change WhatsApp number</Link>
          </li>
        </ul>
      </nav>
      <NotificationForm enabled={profile.whatsappNotificationsEnabled} />
      <form action={signOut}>
        <button type="submit">Sign out</button>
      </form>
      <p>
        <Link href="/profile/delete">Delete account</Link>
      </p>
    </main>
  );
}
