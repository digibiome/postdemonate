'use client';

import Next from '@/components/graphics/next';
import WhatsApp from '@/components/graphics/whatsapp';
import type { ActionResult } from '@/domain/types';
import { handleFollowingToggle } from '@/services/tracking/actions/following';
import Image from 'next/image';
import Link from 'next/link';
import { useActionState } from 'react';

export default function FollowControls({
  tag,
  anonymous,
  initialFollowing,
  confirmed,
  notificationsEnabled,
}: {
  tag: string;
  anonymous: boolean;
  initialFollowing: boolean;
  confirmed: boolean;
  notificationsEnabled: boolean;
}) {
  const [state, action, pending] = useActionState<ActionResult<boolean> | undefined, FormData>(
    handleFollowingToggle,
    undefined,
  );
  const following = state?.ok ? state.data : initialFollowing || confirmed;
  const activationHref = `/activate?redirect=${encodeURIComponent(`/donations/${tag}`)}&followTag=${encodeURIComponent(tag)}`;

  return (
    <div className="grid gap-2">
      {confirmed && notificationsEnabled && (
        <p className="sr-only" role="status">
          You’ll receive notifications on WhatsApp.
        </p>
      )}
      {following && !anonymous && !notificationsEnabled && (
        <p className="text-xs">
          WhatsApp updates are paused. <Link href="/profile">Manage profile</Link>
        </p>
      )}
      {state && !state.ok && (
        <p className="text-xs text-red-600" role="alert">
          {state.message}
        </p>
      )}
      <div className="flex items-baseline gap-3">
        {anonymous ? (
          <Link
            href={activationHref}
            className="relative flex items-center gap-0.5 rounded-lg border-[0.5px] border-stone-500 bg-white px-3 py-1.5 text-xs font-medium text-stone-700"
          >
            WhatsApp <WhatsApp className="size-3.5" />
            <Image
              src="/assets/donation/notification-pointer.svg"
              alt=""
              width={8}
              height={7}
              className="absolute bottom-[-14.5px] left-1/2 hidden -translate-x-1/2 sm:block"
            />
          </Link>
        ) : (
          <form action={action}>
            <input type="hidden" name="donationTag" value={tag} />
            <input type="hidden" name="following" value={String(!following)} />
            <input
              type="hidden"
              name="timezone"
              value={Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kuala_Lumpur'}
            />
            <button
              type="submit"
              disabled={pending}
              className="rounded border-[0.5px] border-stone-400 bg-white px-3 py-1.5 text-sm leading-[1.1] font-normal text-stone-700 disabled:opacity-50"
            >
              {pending ? 'Updating…' : following ? 'Following' : 'Follow'}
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
