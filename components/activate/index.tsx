'use client';
import { handlePhoneActivation } from '@/actions/account/activation';
import { selectFormMessage } from '@/actions/form';
import { useActionRedirect } from '@/components/activate/hooks';
import PhoneInput from '@/components/forms/phone';
import type { ActionState } from '@/domain/types';
import Link from 'next/link';
import { useActionState } from 'react';

export type ActivationFormProps = {
  redirect?: string;
  followTag?: string;
  intercepted?: boolean;
};
export default function ActivationForm({
  redirect,
  followTag,
  intercepted = false,
}: ActivationFormProps) {
  const [status, formAction, isPending] = useActionState<ActionState, FormData>(
    handlePhoneActivation,
    undefined,
  );
  useActionRedirect(status, intercepted);
  const message = selectFormMessage(status);

  return (
    <form className="grid gap-4" action={formAction}>
      {message && (
        <p className="text-sm text-red-600" role="alert">
          {message}
        </p>
      )}
      {redirect !== undefined && <input value={redirect} type="hidden" name="redirect" />}
      {followTag !== undefined && <input value={followTag} type="hidden" name="followTag" />}
      <label className="grid gap-2">
        <span className="text-sm font-normal">WhatsApp number</span>
        <PhoneInput status={status} />
      </label>
      <p className="px-8 text-center text-[0.6875rem] leading-[1.35] tracking-normal text-stone-500 italic sm:px-0 sm:text-left">
        By requesting for OTP, you agree to the{' '}
        <Link className="underline underline-offset-2" href="/terms">
          Terms &amp; Conditions
        </Link>
        .
      </p>
      <button
        className="bg-brand-500 w-full rounded px-4 py-2 text-base leading-none font-normal tracking-normal text-white disabled:opacity-50 sm:w-fit"
        disabled={isPending}
        type="submit"
      >
        {isPending ? 'Requesting…' : 'Request OTP'}
      </button>
    </form>
  );
}
