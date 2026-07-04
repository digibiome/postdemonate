'use client';

import { handleNotificationPreference } from '@/actions/account/profile';
import type { ActionResult } from '@/domain/types';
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
            name="whatsappNotificationsEnabled"
            defaultChecked={checked}
            disabled={pending}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
          />{' '}
          WhatsApp updates
          {pending && <span role="status"> — Saving…</span>}
        </label>
        <p>Pause lifecycle updates without removing followed donations.</p>
        {!pending && state?.message && <p role="status">{state.message}</p>}
      </fieldset>
    </form>
  );
}
