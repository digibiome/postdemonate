'use client';
import { AuthDialogStateContext } from '@/components/auth/context';
import { authClient } from '@/libraries/globals';
import { follow, unfollow } from '@/services/tracking';
import { useContext, useTransition } from 'react';

export default function FollowTrigger({
  className,
  tag,
  onSuccess,
}: {
  className?: string;
  tag: string;
  onSuccess?: () => void;
}) {
  const { data: session, refetch } = authClient.useSession();
  const [, setDialogState] = useContext(AuthDialogStateContext) || [false, () => {}];
  const following = session?.tracking?.some(({ donation }) => donation.tag === tag) || false;
  const [isPending, startTransition] = useTransition();
  function handleFollow() {
    if (!session) {
      setDialogState(true);
      return false;
    }
    if (following) {
      startTransition(async () => {
        await unfollow({ userId: session.user.id, donationTag: tag });
      });
      refetch();
      return false;
    } else {
      startTransition(async () => {
        await follow({
          userId: session.user.id,
          donationTag: tag,
          timezone: new Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
      });
      refetch();
      onSuccess?.();
      return true;
    }
  }

  return (
    <button className={className} type="button" onClick={handleFollow}>
      {isPending ? '...' : session ? (following ? 'Unfollow' : 'Follow donation') : 'WhatsApp'}
    </button>
  );
}
