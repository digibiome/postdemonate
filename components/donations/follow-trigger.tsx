import { AuthDialogStateContext } from '@/components/auth/functions';
import { DonationDialogStateContext } from '@/components/donations/context';
import { authClient } from '@/libraries/better-auth/client';
import { handleFollow } from '@/services/tracking/actions/following';
import { type TransitionStartFunction, useContext } from 'react';

export default function FollowTrigger({
  transition: [isPending, startTransition],
  className,
  tag,
  onSuccess,
}: {
  transition: [isPending: boolean, startTransition: TransitionStartFunction];
  className?: string;
  tag: string;
  onSuccess?: () => void;
}) {
  const { data: session, refetch } = authClient.useSession();
  const [, setDialogState] = useContext(AuthDialogStateContext) || [false, () => {}];
  const [, setDonationDialogState] = useContext(DonationDialogStateContext) || [false, () => {}];
  const following = session?.tracking?.some(({ donationTag }) => donationTag === tag) || false;
  function handleFollow() {
    if (!session) {
      setDialogState(true);
      return false;
    }
    if (following) {
      // startTransition(async () => {
      //   await unfollow({ userId: session.user.id, donationTag: tag });
      // });
      // refetch();
      setDonationDialogState(true);
      return false;
    } else {
      startTransition(async () => {
        await handleFollow({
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
      {isPending ? '...' : session ? (following ? 'View timeline' : 'Follow donation') : 'WhatsApp'}
    </button>
  );
}
