import { DonationDialogStateContext } from '@/components/donation/context-stub';
import { authClient } from '@/libraries/better-auth/client';
import { handleFollow as handleFollowAction } from '@/services/tracking/actions/following';
import { useRouter } from 'next/navigation';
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
  const router = useRouter();
  const { data: session, refetch } = authClient.useSession();
  const [, setDonationDialogState] = useContext(DonationDialogStateContext) || [false, () => {}];
  // TODO: Restore the session tracking lookup after Better Auth exposes the migrated relation.
  // const following = session?.tracking?.some(({ donationTag }) => donationTag === tag) || false;
  const following = false;
  function handleFollow() {
    if (!session) {
      router.push('/activate');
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
        const formData = new FormData();
        formData.set('userId', session.user.id);
        formData.set('donationTag', tag);
        formData.set('timezone', new Intl.DateTimeFormat().resolvedOptions().timeZone);
        await handleFollowAction(undefined, formData);
        await refetch();
        onSuccess?.();
      });
      return true;
    }
  }

  return (
    <button className={className} type="button" onClick={handleFollow}>
      {isPending ? '...' : session ? (following ? 'View timeline' : 'Follow donation') : 'WhatsApp'}
    </button>
  );
}
