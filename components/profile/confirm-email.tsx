'use client';

import { handleSendConfirmation } from '@/actions/account/confirmation';
import { selectFormMessage } from '@/actions/form';
import type { ActionResult } from '@/actions/result';
import { useActionState } from 'react';

/** Shown while the account's email address is unconfirmed. */
export default function ConfirmEmail() {
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(
    handleSendConfirmation,
    undefined,
  );
  if (state?.ok) {
    return (
      <p role="status">
        Confirmation email sent. The link works for 24 hours. If it doesn’t arrive, check your spam
        folder.
      </p>
    );
  }
  const message = selectFormMessage(state);
  return (
    <form action={action}>
      <p>Your email address is not confirmed yet.</p>
      {message && <p role="alert">{message}</p>}
      <button className="underline disabled:opacity-50" type="submit" disabled={pending}>
        {pending ? 'Sending…' : 'Send confirmation email'}
      </button>
    </form>
  );
}
