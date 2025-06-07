'use client';

import { authClient } from '@/libraries/globals';
import { follow, isFollowing } from '@/services/tracking';
import { useContext, useEffect, useMemo } from 'react';
import { FollowContext } from './context';
import clsx from 'clsx';

export default function Follow({
  donationTag,
  donationStatus,
}: {
  donationTag: string;
  donationStatus: string;
}) {
  const { following, setFollowing } = useContext(FollowContext);
  const { data: sessionData } = authClient.useSession();
  const tracker = useMemo(
    () => ({
      userId: sessionData?.user.id ?? '',
      donationTag: donationTag,
      timezone: new Intl.DateTimeFormat().resolvedOptions().timeZone,
    }),
    [sessionData, donationTag],
  );
  useEffect(() => {
    async function updateFollowing() {
      setFollowing(await isFollowing(tracker));
    }
    updateFollowing();
  }, [following, setFollowing, tracker]);
  const statusStyle = clsx('grid items-center rounded-xl bg-stone-700 px-3 py-1 text-stone-200');
  return (
    <>
      {sessionData ? (
        <>
          {following ? (
            <a className={statusStyle} href="#timeline">
              {donationStatus}
            </a>
          ) : (
            <button
              className={statusStyle}
              type="button"
              onClick={async () => setFollowing(await follow(tracker))}
            >
              Follow
            </button>
          )}
        </>
      ) : (
        <button
          className={statusStyle}
          type="button"
          onClick={() => {
            const authDialog: HTMLDialogElement | null = document.querySelector('#auth-dialog');
            if (authDialog) {
              authDialog.showModal();
            }
          }}
        >
          {donationStatus}
        </button>
      )}
    </>
  );
}
