'use client';
import { GochiHandType } from '@/libraries/fonts';
import { useContext, useEffect, useMemo } from 'react';
import { FollowContext } from '../tracking/context';
import { authClient } from '@/libraries/globals';
import { follow, isFollowing, unfollow } from '@/services/tracking';
import clsx from 'clsx';
export default function CTA({ className, tag }: { className?: string; tag: string }) {
  const { following, setFollowing } = useContext(FollowContext);
  const { data: sessionData } = authClient.useSession();
  const tracker = useMemo(
    () => ({
      userId: sessionData?.user.id ?? '',
      donationTag: tag,
      timezone: new Intl.DateTimeFormat().resolvedOptions().timeZone,
    }),
    [sessionData, tag],
  );
  useEffect(() => {
    async function updateFollowing() {
      setFollowing(await isFollowing(tracker));
    }
    updateFollowing();
  }, [following, setFollowing, tracker]);
  return (
    <p
      className={clsx(
        className,
        'grid grid-cols-[1fr_auto] gap-1 rounded-sm bg-stone-800 px-3 py-2.5 leading-[1.15] text-stone-200 sm:grid-cols-1 sm:gap-4 sm:rounded-none sm:bg-transparent sm:py-0 sm:text-[1.4rem] sm:text-stone-700',
      )}
    >
      {sessionData && following ? (
        <span>
          {"You're "}
          <span className={`${GochiHandType.className} text-[1.225em] leading-0`}>following</span>
          {' the progress of this donation'}
        </span>
      ) : (
        <span>
          {'Get '}
          <span className={`${GochiHandType.className} text-[1.225em] leading-0`}>notified</span>
          {' on the progress of this donation'}
        </span>
      )}
      <button
        className="flex items-center justify-center gap-2 self-center rounded-lg border border-stone-600 bg-stone-900/50 px-3 py-1.5 text-sm leading-none font-medium sm:justify-self-start sm:border-stone-300 sm:bg-stone-100"
        type="button"
        onClick={
          sessionData
            ? following
              ? async () => setFollowing(await unfollow(tracker))
              : async () => setFollowing(await follow(tracker))
            : () => {
                const authDialog: HTMLDialogElement | null = document.querySelector('#auth-dialog');
                if (authDialog) {
                  authDialog.showModal();
                }
              }
        }
      >
        {sessionData ? (following ? 'Unfollow' : 'Follow') : 'WhatsApp'}
      </button>
    </p>
  );
}
