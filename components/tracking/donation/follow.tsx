'use client';

import Next from '@/components/graphics/next';
import { subscribeBrowser } from '@/components/tracking/donation/subscribe';
import type { ActionResult } from '@/domain/types';
import { handleFollowingToggle, handleNotifyMe } from '@/services/tracking/actions/following';
import Link from 'next/link';
import { useActionState } from 'react';

type FollowState = ActionResult<boolean> | undefined;

const buttonStyle =
  'rounded border-[0.5px] border-stone-400 bg-white px-3 py-1.5 text-sm leading-[1.1] font-normal text-stone-700 disabled:opacity-50';

export default function FollowControls({
  tag,
  following,
  notified,
  vapidPublicKey,
}: {
  tag: string;
  following: boolean;
  /** Whether this visitor already receives notifications in some browser. */
  notified: boolean;
  vapidPublicKey?: string;
}) {
  const [notifyState, notify, notifyPending] = useActionState<FollowState, FormData>(
    async (previous, formData) => {
      const result = await subscribeBrowser(vapidPublicKey);
      if (!result.ok) return { ok: false, errorCode: 'NOTIFICATIONS', message: result.message };
      formData.set('subscription', JSON.stringify(result.subscription));
      return await handleNotifyMe(previous, formData);
    },
    undefined,
  );
  const [toggleState, toggle, togglePending] = useActionState<FollowState, FormData>(
    handleFollowingToggle,
    undefined,
  );
  const notifyFailed = notifyState?.ok === false;
  const error = [notifyState, toggleState].find((state) => state?.ok === false);
  const context = (
    <>
      <input type="hidden" name="donationTag" value={tag} />
      <input type="hidden" name="following" value={String(!following)} />
      <input
        type="hidden"
        name="timezone"
        value={Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kuala_Lumpur'}
        suppressHydrationWarning
      />
    </>
  );

  return (
    <div className="grid gap-2">
      {following && notified && (
        <p className="text-xs" role="status">
          You’ll get a notification when this donation moves.
        </p>
      )}
      {error?.ok === false && !(following && notified) && (
        <p className="text-xs text-red-600" role="alert">
          {error.message}
        </p>
      )}
      <div className="flex flex-wrap items-baseline gap-3">
        {!(following && notified) && (
          <form action={notify}>
            {context}
            <button type="submit" disabled={notifyPending} className={buttonStyle}>
              {notifyPending ? 'Turning on…' : 'Get notified'}
            </button>
          </form>
        )}
        {(following || notifyFailed) && (
          <form action={toggle}>
            {context}
            <button type="submit" disabled={togglePending} className={buttonStyle}>
              {togglePending
                ? 'Updating…'
                : following
                  ? 'Following'
                  : 'Follow without notifications'}
            </button>
          </form>
        )}
        <Link
          href={`/donations/${encodeURIComponent(tag)}/summary`}
          className="text-brand-700 flex items-center text-sm leading-[1.1] font-medium tracking-[-0.02em]"
        >
          Donation summary
          <Next className="size-2" strokeWidth={2} />
        </Link>
      </div>
    </div>
  );
}
