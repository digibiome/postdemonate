'use client';
import { handleRequestReset, handleResetPassword } from '@/actions/account/password-reset';
import { selectFieldMessage, selectFormMessage } from '@/actions/form';
import Field, { submitStyle } from '@/components/activate/field';
import { accountPath } from '@/components/activate/utilities';
import type { ActionResult } from '@/domain/types';
import Link from 'next/link';
import { useActionState } from 'react';

const linkStyle = 'text-sm underline underline-offset-2';

export function RequestResetForm() {
  const [state, action, pending] = useActionState<ActionResult<string> | undefined, FormData>(
    handleRequestReset,
    undefined,
  );
  if (state?.ok) {
    return (
      <div className="grid gap-3 text-sm" role="status">
        <p>
          If <strong className="break-all">{state.data}</strong> has an account, a reset link is on
          its way. It works for one hour.
        </p>
        <p>Nothing after a few minutes? Check your spam folder.</p>
      </div>
    );
  }
  const error = state && !state.ok ? state : undefined;
  const emailError = selectFieldMessage(error, 'email');
  return (
    <form className="grid gap-3" action={action}>
      <p className="text-sm">Enter your email and we’ll send you a link to choose a new one.</p>
      {error && !emailError && (
        <p className="text-sm text-red-600" role="alert">
          {selectFormMessage(error)}
        </p>
      )}
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        maxLength={254}
        error={emailError}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button className={submitStyle} disabled={pending} type="submit">
          {pending ? 'Sending…' : 'Send link'}
        </button>
        <Link className={linkStyle} href={accountPath(undefined, 'signin')}>
          Back to sign in
        </Link>
      </div>
    </form>
  );
}

export function ExpiredLink() {
  return (
    <div className="grid justify-items-start gap-3 text-sm">
      <p role="alert">This link has expired or was already used.</p>
      <Link className={linkStyle} href="/reset-password">
        Get a new link
      </Link>
    </div>
  );
}

export function NewPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<ActionResult<null> | undefined, FormData>(
    handleResetPassword,
    undefined,
  );
  if (state?.ok) {
    return (
      <div className="grid justify-items-start gap-3 text-sm" role="status">
        <p>Your password is changed, and you’ve been signed out on all devices.</p>
        <Link className={linkStyle} href={accountPath(undefined, 'signin')}>
          Sign in
        </Link>
      </div>
    );
  }
  const error = state && !state.ok ? state : undefined;
  const passwordError = selectFieldMessage(error, 'password');
  if (error && !passwordError) return <ExpiredLink />;
  return (
    <form className="grid gap-3" action={action}>
      <input type="hidden" name="token" value={token} />
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        maxLength={128}
        error={passwordError}
      />
      <button className={`${submitStyle} justify-self-start`} disabled={pending} type="submit">
        {pending ? 'Saving…' : 'Save password'}
      </button>
    </form>
  );
}
