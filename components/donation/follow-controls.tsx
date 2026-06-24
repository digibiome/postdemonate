'use client';

import type { ActionResult } from '@/domain/types';
import { handleFollowingToggle } from '@/services/tracking/actions/following';
import { Bell, Check, FileText } from 'lucide-react';
import Link from 'next/link';
import { useActionState } from 'react';

export default function FollowControls({
  tag,
  anonymous,
  initialFollowing,
  confirmed,
  onSummary,
}: {
  tag: string;
  anonymous: boolean;
  initialFollowing: boolean;
  confirmed: boolean;
  onSummary: () => void;
}) {
  const [state, action, pending] = useActionState<ActionResult<boolean> | undefined, FormData>(
    handleFollowingToggle,
    undefined,
  );
  const following = state?.ok ? state.data : initialFollowing || confirmed;
  const activationHref = `/activate?redirect=${encodeURIComponent(`/donations/${tag}?details=true`)}&followTag=${encodeURIComponent(tag)}`;

  return (
    <div className="grid gap-3">
      {confirmed && (
        <p
          className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
          role="status"
        >
          <Check className="size-4" /> You’ll receive notifications on WhatsApp.
        </p>
      )}
      {state && !state.ok && (
        <p className="text-xs text-red-600" role="alert">
          {state.message}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        {anonymous ? (
          <Link
            href={activationHref}
            className="bg-brand-500 flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 font-semibold text-white"
          >
            <Bell className="size-4" /> WhatsApp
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
              className={`flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2.5 font-semibold disabled:opacity-50 ${following ? 'border-brand-500 bg-brand-500 text-white' : 'border-stone-400 bg-white'}`}
            >
              {following && <Check className="size-4" />}
              {pending ? 'Updating…' : following ? 'Following' : 'Follow'}
            </button>
          </form>
        )}
        <button
          type="button"
          onClick={onSummary}
          className="flex items-center justify-center gap-2 rounded-lg border border-stone-400 bg-white px-3 py-2.5 font-semibold"
        >
          <FileText className="size-4" /> Summary
        </button>
      </div>
      {anonymous && (
        <Link
          href={activationHref}
          className="text-brand-600 border-t border-stone-300 pt-3 text-xs font-semibold underline underline-offset-4"
        >
          Get notified on the progress of this donation
        </Link>
      )}
    </div>
  );
}
