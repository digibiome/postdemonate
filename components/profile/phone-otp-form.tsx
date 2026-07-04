'use client';

import { handlePhoneChangeResend, handlePhoneChangeVerification } from '@/actions/account/profile';
import { selectFieldMessage, selectFormMessage } from '@/actions/form';
import { useActionRedirect } from '@/components/activate/hooks';
import type { ActionState } from '@/domain/types';
import { useActionState } from 'react';

function Candidate({ code, phone }: { code: string; phone: string }) {
  return (
    <>
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="phone" value={phone} />
    </>
  );
}

export default function PhoneChangeOTPForm({
  code,
  phone,
  intercepted = false,
}: {
  code: string;
  phone: string;
  intercepted?: boolean;
}) {
  const [state, verify, pending] = useActionState<ActionState, FormData>(
    handlePhoneChangeVerification,
    undefined,
  );
  const [resendState, resend, resending] = useActionState<ActionState, FormData>(
    handlePhoneChangeResend,
    undefined,
  );
  useActionRedirect(state, intercepted);
  const otpError = selectFieldMessage(state, 'otp');
  const message = selectFormMessage(state);
  return (
    <>
      <p>Enter the OTP sent to {code + phone}.</p>
      <form action={verify}>
        <Candidate code={code} phone={phone} />
        <label htmlFor="otp">One-time password</label>
        <input
          id="otp"
          name="otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          minLength={6}
          maxLength={6}
          required
          aria-invalid={Boolean(otpError) || undefined}
          aria-describedby={otpError ? 'otp-error' : undefined}
        />
        {otpError && <p id="otp-error">{otpError}</p>}
        {message && !otpError && <p role="alert">{message}</p>}
        <button type="submit" disabled={pending}>
          {pending ? 'Verifying…' : 'Verify and change number'}
        </button>
      </form>
      <form action={resend}>
        <Candidate code={code} phone={phone} />
        <button type="submit" disabled={resending}>
          {resending ? 'Sending…' : 'Resend OTP'}
        </button>
        {resendState !== undefined && 'resendAvailableAt' in resendState && (
          <p role="status">OTP requested.</p>
        )}
      </form>
    </>
  );
}
