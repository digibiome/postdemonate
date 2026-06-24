'use client';
import {
  handleOTPResend,
  handleOTPVerification,
  handlePhoneChange,
} from '@/actions/account/activation';
import { selectFieldMessage, selectFormMessage } from '@/actions/form';
import { useActionRedirect } from '@/components/activate/hooks';
import type { ActivationFormProps } from '.';
import { resolvePhoneCodeOptions, selectPhoneDefaults } from '@/components/forms/phone/form';
import type { ActionState } from '@/domain/types';
import { useTrackingSession } from '@/services/account/session/client';
import Image from 'next/image';
import { useActionState, useEffect, useState } from 'react';

function HiddenContext({
  redirect,
  followTag,
}: Pick<ActivationFormProps, 'redirect' | 'followTag'>) {
  return (
    <>
      {redirect !== undefined && <input value={redirect} type="hidden" name="redirect" />}
      {followTag !== undefined && <input value={followTag} type="hidden" name="followTag" />}
    </>
  );
}

export default function PhoneOTPForm({
  redirect,
  followTag,
  intercepted = false,
  resendAvailableAt,
}: ActivationFormProps & { resendAvailableAt?: string }) {
  const [status, OTPVerificationAction, isPending] = useActionState<ActionState, FormData>(
    handleOTPVerification,
    undefined,
  );
  const [changePhoneStatus, changePhoneAction, changePhoneIsPending] = useActionState<
    ActionState,
    FormData
  >(handlePhoneChange, undefined);
  const [resendStatus, resendAction, resendIsPending] = useActionState<ActionState, FormData>(
    handleOTPResend,
    undefined,
  );
  useActionRedirect(status, intercepted);
  useActionRedirect(changePhoneStatus, intercepted);
  const otpStatus = selectFieldMessage(status, 'otp');
  const message = selectFormMessage(status);
  const { data: session } = useTrackingSession();
  const phone = selectPhoneDefaults(session?.user);
  const region = resolvePhoneCodeOptions(phone.code).region;
  const latestDeadline =
    resendStatus && 'resendAvailableAt' in resendStatus
      ? resendStatus.resendAvailableAt
      : resendAvailableAt;
  const [now, setNow] = useState(() => Date.now());
  const remaining = latestDeadline
    ? Math.max(0, Math.ceil((new Date(latestDeadline).getTime() - now) / 1000))
    : 0;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="grid gap-5" aria-label="Verify OTP">
      <form
        className="flex items-center gap-2"
        action={changePhoneAction}
        aria-label="Change phone number"
      >
        <HiddenContext redirect={redirect} followTag={followTag} />
        <Image alt="" width={24} height={16} src={`/assets/flags/${region}.svg`} />
        <p className="grow text-sm font-medium">
          {phone.code} •••• {phone.phone.slice(-4)}
        </p>
        <button
          className="text-brand-600 text-sm font-semibold underline underline-offset-2"
          type="submit"
          disabled={changePhoneIsPending}
        >
          {changePhoneIsPending ? 'Changing…' : 'Change'}
        </button>
      </form>

      <form className="grid gap-3" action={OTPVerificationAction} aria-label="Verify phone number">
        <HiddenContext redirect={redirect} followTag={followTag} />
        <input
          type="hidden"
          name="timezone"
          value={Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kuala_Lumpur'}
        />
        <label className="text-sm font-medium" htmlFor="otp">
          One-time password
        </label>
        <input
          className="focus:border-brand-500 focus:outline-brand-200 rounded-lg border border-stone-400 bg-white px-4 py-3 text-center font-mono text-xl tracking-[0.45em] focus:outline-2"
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
        {message && !otpStatus && (
          <p className="text-xs text-red-600" role="alert">
            {message}
          </p>
        )}
        <button
          className="bg-brand-500 rounded-lg px-4 py-3 font-semibold text-white disabled:opacity-50"
          disabled={isPending}
          type="submit"
        >
          {isPending ? 'Verifying…' : 'Verify'}
        </button>
      </form>

      <form action={resendAction} className="text-center" aria-label="Resend OTP">
        <HiddenContext redirect={redirect} followTag={followTag} />
        <button
          className="text-sm font-semibold underline underline-offset-2 disabled:cursor-not-allowed disabled:text-stone-400"
          disabled={remaining > 0 || resendIsPending}
          type="submit"
        >
          {resendIsPending
            ? 'Sending…'
            : remaining > 0
              ? `Resend OTP in 0:${String(remaining).padStart(2, '0')}`
              : 'Resend OTP'}
        </button>
      </form>
    </section>
  );
}
