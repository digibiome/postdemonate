'use client';

import { handleNotificationPreference } from '@/actions/account/profile';
import type { ActionResult } from '@/actions/result';
import { useActionState } from 'react';

export default function NotificationForm({ enabled }: { enabled: boolean }) {
  const [state, action, pending] = useActionState<ActionResult<boolean> | undefined, FormData>(
    handleNotificationPreference,
    undefined,
  );
  const checked = state?.ok ? state.data : enabled;
  return (
    <form action={action}>
      <fieldset>
        <legend>Notifications</legend>
        <label>
          <input
            key={String(checked)}
            type="checkbox"
            name="notificationsEnabled"
            defaultChecked={checked}
            disabled={pending}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
          />{' '}
          Browser notifications
          {pending && <span role="status"> — Saving…</span>}
        </label>
        <p>Pause donation updates in all your browsers without removing followed donations.</p>
        {!pending && state?.message && <p role="status">{state.message}</p>}
      </fieldset>
    </form>
  );
}
