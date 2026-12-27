'use client';
import { handleCreateAccount, handleSignIn } from '@/actions/account/credentials';
import { selectFieldMessage, selectFormMessage } from '@/actions/form';
import Field, { submitStyle } from '@/components/activate/field';
import { useActionRedirect } from '@/components/activate/hooks';
import AccountLink from '@/components/activate/link';
import { accountPath, type AccountMode } from '@/components/activate/utilities';
import type { ActionResult, Redirection } from '@/actions/result';
import Link from 'next/link';
import { useActionState } from 'react';

export type AccountFormProps = { mode: AccountMode; redirect?: string };

export default function AccountForm({ mode, redirect }: AccountFormProps) {
  const creating = mode === 'create';
  const [status, formAction, isPending] = useActionState<
    ActionResult<Redirection> | undefined,
    FormData
  >(creating ? handleCreateAccount : handleSignIn, undefined);
  // A full navigation, so every part of the page picks up the new session.
  useActionRedirect(status, false);
  const emailError = selectFieldMessage(status, 'email');
  const passwordError = selectFieldMessage(status, 'password');
  const message = selectFormMessage(status);

  return (
    <form className="grid gap-3" action={formAction}>
      {creating && (
        <p className="text-sm">
          Keep your followed donations and open them on any device. We’ll email you a link to
          confirm your address.
        </p>
      )}
      {message && !emailError && !passwordError && (
        <p className="text-danger text-sm" role="alert">
          {message}
        </p>
      )}
      {redirect !== undefined && <input value={redirect} type="hidden" name="redirect" />}
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        maxLength={254}
        error={emailError}
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={creating ? 'new-password' : 'current-password'}
        minLength={creating ? 8 : undefined}
        maxLength={128}
        error={passwordError}
      />
      {!creating && (
        <Link className="text-sm underline underline-offset-2" href="/reset-password">
          Forgot your password?
        </Link>
      )}
      {creating && (
        <p className="text-ink-muted text-[0.6875rem] leading-[1.35] tracking-normal italic">
          By creating an account, you agree to the{' '}
          <Link className="underline underline-offset-2" href="/terms">
            Terms &amp; Conditions
          </Link>
          .
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button className={submitStyle} disabled={isPending} type="submit">
          {creating
            ? isPending
              ? 'Creating…'
              : 'Create account'
            : isPending
              ? 'Signing in…'
              : 'Sign in'}
        </button>
        <AccountLink
          className="text-sm underline underline-offset-2"
          href={accountPath(redirect, creating ? 'signin' : 'create')}
        >
          {creating ? 'I have an account' : 'Create an account'}
        </AccountLink>
      </div>
    </form>
  );
}
