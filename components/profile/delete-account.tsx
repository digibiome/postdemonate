'use client';

import { handleDeleteAccount } from '@/actions/account/profile';
import { selectFormMessage } from '@/actions/form';
import type { ActionResult } from '@/actions/result';
import { useRouter } from 'next/navigation';
import { useActionState } from 'react';

export default function DeleteAccount() {
  const router = useRouter();
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(
    handleDeleteAccount,
    undefined,
  );
  return (
    <form action={action}>
      <p>This permanently deletes your tracker account and removes all followed donations.</p>
      {selectFormMessage(state) && <p role="alert">{selectFormMessage(state)}</p>}
      <button type="button" onClick={() => router.back()} disabled={pending}>
        Cancel
      </button>{' '}
      <button type="submit" disabled={pending}>
        {pending ? 'Deleting…' : 'Delete account'}
      </button>
    </form>
  );
}
