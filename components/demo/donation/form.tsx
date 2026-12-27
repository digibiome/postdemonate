'use client';
import { handleDonate } from '@/actions/collection/donation';
import type { ActionResult } from '@/domain/types';
import type { DonateResponse } from '@/services/collection/types';
import { useActionState, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';

/** Makes a demo donation: the shop puts one or more `DonateButton`s in it. */
export default function DonationForm({
  demoKey,
  className,
  messageClassName = 'text-center',
  children,
}: {
  demoKey: string;
  className?: string;
  messageClassName?: string;
  children: ReactNode;
}) {
  const [status, formAction, isPending] = useActionState<
    ActionResult<DonateResponse> | undefined,
    FormData
  >(handleDonate, undefined);
  return (
    <form className={className} action={formAction}>
      <input type="hidden" name="demoKey" value={demoKey} />
      <input
        type="hidden"
        name="timezone"
        value={Intl.DateTimeFormat().resolvedOptions().timeZone}
      />
      {children}
      <output className={`text-danger-deep ${messageClassName}`}>
        {!isPending && status?.message}
      </output>
    </form>
  );
}

/** Donates this amount, in minor units. Every button of the form waits while one is sending. */
export function DonateButton({
  amount,
  className,
  waiting = '...',
  children,
}: {
  amount: number;
  className?: string;
  waiting?: string;
  children: ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending} name="amount" type="submit" value={amount}>
      {pending ? waiting : children}
    </button>
  );
}
