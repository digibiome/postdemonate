'use client';
import { handleConfirmEmail } from '@/actions/account/confirmation';
import { submitStyle } from '@/components/activate/field';
import type { ActionResult } from '@/actions/result';
import Link from 'next/link';
import { useActionState } from 'react';

const linkStyle = 'text-sm underline underline-offset-2';

export function ExpiredConfirmation() {
  return (
    <div className="grid justify-items-start gap-3 text-sm">
      <p role="alert">This link has expired. You can send a new one from your profile.</p>
      <Link className={linkStyle} href="/profile">
        Open your profile
      </Link>
    </div>
  );
}

export function EmailConfirmed() {
  return (
    <div className="grid justify-items-start gap-3 text-sm" role="status">
      <p>Your email address is confirmed.</p>
      <Link className={linkStyle} href="/donations">
        See your followed donations
      </Link>
    </div>
  );
}

/** Asks for a press, because mail scanners open links by themselves. */
export function ConfirmEmailForm({ token, email }: { token: string; email: string }) {
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(
    handleConfirmEmail,
    undefined,
  );
  if (state?.ok) return <EmailConfirmed />;
  if (state) return <ExpiredConfirmation />;
  return (
    <form className="grid gap-3" action={action}>
      <input type="hidden" name="token" value={token} />
      <p className="text-sm">
        Confirm that <strong className="break-all">{email}</strong> is your address and that you
        created this account.
      </p>
      <button className={`${submitStyle} justify-self-start`} disabled={pending} type="submit">
        {pending ? 'Confirming…' : 'Confirm email'}
      </button>
    </form>
  );
}
