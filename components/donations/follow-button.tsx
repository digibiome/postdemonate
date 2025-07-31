'use client';
import AuthContext from '@/components/auth/context';
import { authClient } from '@/libraries/globals';
import { follow, unfollow } from '@/services/tracking';
import { useContext } from 'react';

export default function FollowButton({ className, tag }: { className?: string; tag: string }) {
  const { data: session, refetch } = authClient.useSession();
  const isFollowing = session?.tracking?.some(({ donation }) => donation.tag === tag) || false;
  const dialogRef = useContext(AuthContext);

  return (
    <button
      className={className}
      type="button"
      onClick={
        session
          ? isFollowing
            ? async () => {
                await unfollow({ userId: session.user.id, donationTag: tag });
                refetch();
              }
            : async () => {
                await follow({
                  userId: session.user.id,
                  donationTag: tag,
                  timezone: new Intl.DateTimeFormat().resolvedOptions().timeZone,
                });
                refetch();
              }
          : () => {
              dialogRef?.current?.showModal();
            }
      }
    >
      {session ? (isFollowing ? 'Unfollow' : 'Follow') : 'WhatsApp'}
    </button>
  );
}
