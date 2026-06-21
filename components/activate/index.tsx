'use client';
import { handlePhoneActivation } from '@/actions/account/activation';
import { selectFormMessage } from '@/actions/form';
import { useActionRedirect } from '@/components/activate/hooks';
import PhoneInput from '@/components/forms/phone';
import type { ActionState } from '@/domain/types';
import { useActionState } from 'react';

export type ActivationFormProps = {
  redirect?: string;
  intercepted?: boolean;
};
export default function ActivationForm({ redirect, intercepted = false }: ActivationFormProps) {
  const [status, formAction, isPending] = useActionState<ActionState, FormData>(
    handlePhoneActivation,
    undefined,
  );
  useActionRedirect(status, intercepted);
  const message = selectFormMessage(status);

  return (
    <form className="grid gap-2 place-self-center-safe" action={formAction}>
      {message && (
        <p className="text-sm text-red-600" role="alert">
          {message}
        </p>
      )}
      {redirect !== undefined && <input value={redirect} type="hidden" name="redirect" />}
      <PhoneInput status={status} />
      <button className="bg-brand-500 rounded px-4 py-2.5 text-white" type="submit">
        {isPending ? '...' : 'Request OTP'}
      </button>
    </form>
  );
}
