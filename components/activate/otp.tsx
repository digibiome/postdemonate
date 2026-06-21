'use client';
import { handleOTPVerification, handlePhoneChange } from '@/actions/account/activation';
import { selectFieldMessage } from '@/actions/form';
import { useActionRedirect } from '@/components/activate/hooks';
import type { ActivationFormProps } from '.';
import PhoneInput from '@/components/forms/phone';
import type { ActionState } from '@/domain/types';
import { useActionState } from 'react';

export default function PhoneOTPForm({ redirect, intercepted = false }: ActivationFormProps) {
  const [status, OTPVerificationAction, isPending] = useActionState<ActionState, FormData>(
    handleOTPVerification,
    undefined,
  );
  const [changePhoneStatus, changePhoneAction, changePhoneIsPending] = useActionState<
    ActionState,
    FormData
  >(handlePhoneChange, undefined);
  useActionRedirect(status, intercepted);
  useActionRedirect(changePhoneStatus, intercepted);
  const otpStatus = selectFieldMessage(status, 'otp');

  return (
    <section aria-label="Activate account">
      <form action={changePhoneAction} aria-label="Change phone number">
        {redirect !== undefined && <input value={redirect} type="hidden" name="redirect" />}
        <PhoneInput status={changePhoneStatus} />
        <button type="submit">{changePhoneIsPending ? '...' : 'Change'}</button>
      </form>

      <form action={OTPVerificationAction} aria-label="Verify phone number">
        {redirect !== undefined && <input value={redirect} type="hidden" name="redirect" />}
        <label htmlFor="otp">OTP</label>
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]{6}"
          minLength={6}
          maxLength={6}
          required
          name="otp"
          id="otp"
          autoComplete="one-time-code"
          aria-invalid={Boolean(otpStatus) || undefined}
          aria-describedby={otpStatus ? 'otp-status' : undefined}
        />
        {otpStatus && (
          <p id="otp-status" className="text-xs text-red-600">
            {otpStatus}
          </p>
        )}
        <button type="submit">{isPending ? '...' : 'Verify'}</button>
      </form>
    </section>
  );
}
