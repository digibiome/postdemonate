import UnfollowForm from '@/components/donations/unfollow-form';
import Header from '@/components/shared/header';
import { ensureSession } from '@/services/account/session/server';
import { getFollowingDonations } from '@/services/tracking';
import Link from 'next/link';

export default async function Donations() {
  const { user } = await ensureSession();
  const donations = await getFollowingDonations(user.id);

  return (
    <>
      <Header />
      <main>
        <h1>Followed donations</h1>
        {donations.length === 0 ? (
          <p>No followed donations.</p>
        ) : (
          <ul>
            {donations.map(({ tag }) => (
              <li key={tag}>
                <Link href={`/donations/${encodeURIComponent(tag)}`}>{tag}</Link>
                <UnfollowForm donationTag={tag} />
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
