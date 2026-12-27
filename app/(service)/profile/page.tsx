import Devices from '@/components/profile/devices';
import NotificationForm from '@/components/profile/notification-form';
import SignOut from '@/components/profile/sign-out';
import { DEFAULT_TIMEZONE } from '@/domain/timezone';
import { prisma } from '@/libraries/prisma';
import { hasPassword } from '@/services/account/credentials';
import { ensureSession } from '@/services/account/session/server';
import { listPushSubscriptions } from '@/services/account/tracker/notification';
import { ensureTrackerProfile } from '@/services/account/tracker/profile';
import Link from 'next/link';
import { redirect } from 'next/navigation';

export default async function Profile() {
  const { user } = await ensureSession();
  if (user.isAnonymous) redirect('/activate?redirect=/profile');
  const [profile, followedDonations, credentials, subscriptions] = await Promise.all([
    ensureTrackerProfile(user.id),
    prisma.tracking.count({ where: { userId: user.id } }),
    hasPassword(user.id),
    listPushSubscriptions(user.id),
  ]);

  return (
    <main>
      <header>
        <h1>Profile</h1>
      </header>
      <dl>
        {credentials && (
          <>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </>
        )}
        <dt>Followed donations</dt>
        <dd>{followedDonations}</dd>
      </dl>
      <nav aria-label="Profile actions">
        <ul>
          <li>
            <Link href="/donations">View followed donations</Link>
          </li>
          {!credentials && (
            <li>
              <Link href="/activate?redirect=/profile">Add an email and password</Link>
            </li>
          )}
        </ul>
      </nav>
      <NotificationForm enabled={profile.notificationsEnabled} />
      <Devices
        devices={subscriptions.map(({ endpoint, browser, createdAt }) => ({
          endpoint,
          name: browser ?? 'Unnamed browser',
          added: createdAt.toLocaleDateString('en-MY', {
            dateStyle: 'medium',
            timeZone: DEFAULT_TIMEZONE,
          }),
        }))}
      />
      <SignOut />
      <p>
        <Link href="/profile/delete">Delete account</Link>
      </p>
    </main>
  );
}
