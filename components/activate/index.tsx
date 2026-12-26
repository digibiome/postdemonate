'use client';
import { handleCreateAccount, handleSignIn } from '@/actions/account/credentials';
import { selectFieldMessage, selectFormMessage } from '@/actions/form';
import { useActionRedirect } from '@/components/activate/hooks';
import { accountPath, type AccountMode } from '@/components/activate/utilities';
import type { ActionState } from '@/domain/types';
import Link from 'next/link';
import { useActionState } from 'react';

export type AccountFormProps = { mode: AccountMode; redirect?: string };

const inputStyle =
  'h-10 w-full rounded border border-stone-300 bg-stone-50 px-3 tracking-normal focus:outline-2 focus:-outline-offset-2 focus:outline-current/75';

export default function AccountForm({ mode, redirect }: AccountFormProps) {
  const creating = mode === 'create';
  const [status, formAction, isPending] = useActionState<ActionState, FormData>(
    creating ? handleCreateAccount : handleSignIn,
    undefined,
  );
  // A full navigation, so every part of the page picks up the new session.
  useActionRedirect(status, false);
  const emailError = selectFieldMessage(status, 'email');
  const passwordError = selectFieldMessage(status, 'password');
  const message = selectFormMessage(status);

  return (
    <form className="grid gap-3" action={formAction}>
      {creating && (
        <p className="text-sm">Keep your followed donations and open them on any device.</p>
      )}
      {message && !emailError && !passwordError && (
        <p className="text-sm text-red-600" role="alert">
          {message}
        </p>
      )}
      {redirect !== undefined && <input value={redirect} type="hidden" name="redirect" />}
      <div className="grid gap-1.5">
        <label className="text-sm" htmlFor="email">
          Email
        </label>
        <input
          className={inputStyle}
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          aria-invalid={Boolean(emailError) || undefined}
          aria-describedby={emailError ? 'email-error' : undefined}
        />
        {emailError && (
          <p id="email-error" className="text-xs text-red-600">
            {emailError}
          </p>
        )}
      </div>
      <div className="grid gap-1.5">
        <label className="text-sm" htmlFor="password">
          Password
        </label>
        <input
          className={inputStyle}
          id="password"
          name="password"
          type="password"
          autoComplete={creating ? 'new-password' : 'current-password'}
          minLength={creating ? 8 : undefined}
          maxLength={128}
          required
          aria-invalid={Boolean(passwordError) || undefined}
          aria-describedby={passwordError ? 'password-error' : undefined}
        />
        {passwordError && (
          <p id="password-error" className="text-xs text-red-600">
            {passwordError}
          </p>
        )}
      </div>
      {creating && (
        <p className="text-[0.6875rem] leading-[1.35] tracking-normal text-stone-500 italic">
          By creating an account, you agree to the{' '}
          <Link className="underline underline-offset-2" href="/terms">
            Terms &amp; Conditions
          </Link>
          .
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          className="bg-brand-500 rounded px-4 py-2 text-base leading-none font-normal tracking-normal text-white disabled:opacity-50"
          disabled={isPending}
          type="submit"
        >
          {creating
            ? isPending
              ? 'Creating…'
              : 'Create account'
            : isPending
              ? 'Signing in…'
              : 'Sign in'}
        </button>
        <Link
          className="text-sm underline underline-offset-2"
          href={accountPath(redirect, creating ? 'signin' : 'create')}
          replace
        >
          {creating ? 'I have an account' : 'Create an account'}
        </Link>
      </div>
    </form>
  );
}
