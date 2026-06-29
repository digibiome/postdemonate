'use client';

import { handleUnfollow } from '@/services/tracking/actions/unfollowing';
import { useActionState } from 'react';

export default function UnfollowForm({ donationTag }: { donationTag: string }) {
  const [state, formAction, pending] = useActionState(handleUnfollow, undefined);

  return (
    <form action={formAction}>
      <input type="hidden" name="donationTag" value={donationTag} />
      <button type="submit" disabled={pending}>
        {pending ? 'Unfollowing…' : 'Unfollow'}
      </button>
      {state && !state.ok && <p role="alert">{state.message}</p>}
    </form>
  );
}
