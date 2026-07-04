'use client';

import { handlePhoneChangeRequest } from '@/actions/account/profile';
import { selectFieldMessage, selectFormMessage } from '@/actions/form';
import { useActionRedirect } from '@/components/activate/hooks';
import PHONECODESEN from '@/components/forms/phone/codes';
import type { ActionState } from '@/domain/types';
import { useActionState } from 'react';

export default function PhoneChangeForm({ intercepted = false }: { intercepted?: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    handlePhoneChangeRequest,
    undefined,
  );
  useActionRedirect(state, intercepted);
  const codeError = selectFieldMessage(state, 'code');
  const phoneError = selectFieldMessage(state, 'phone');
  const message = selectFormMessage(state);
  return (
    <form action={action}>
      <fieldset disabled={pending}>
        <legend>New WhatsApp number</legend>
        <label htmlFor="code">Calling code</label>
        <select
          id="code"
          name="code"
          defaultValue="+60"
          aria-invalid={Boolean(codeError) || undefined}
          aria-describedby={codeError ? 'code-error' : undefined}
        >
          {Object.entries(PHONECODESEN).map(([region, detail]) => (
            <option key={region} value={detail.secondary}>
              {detail.primary} {detail.secondary}
            </option>
          ))}
        </select>
        {codeError && <p id="code-error">{codeError}</p>}
        <label htmlFor="phone">Phone number</label>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="numeric"
          pattern="[0-9]{4,14}"
          minLength={4}
          maxLength={14}
          required
          aria-invalid={Boolean(phoneError) || undefined}
          aria-describedby={phoneError ? 'phone-error' : undefined}
        />
        {phoneError && <p id="phone-error">{phoneError}</p>}
        {message && !codeError && !phoneError && <p role="alert">{message}</p>}
        <button type="submit">{pending ? 'Requesting…' : 'Request OTP'}</button>
      </fieldset>
    </form>
  );
}
