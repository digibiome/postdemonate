'use client';
import { handleSignIn } from '@/actions/account/credentials';
import { selectFieldMessage, selectFormMessage } from '@/actions/form';
import Field, { submitStyle } from '@/components/activate/field';
import { useActionRedirect } from '@/components/activate/hooks';
import type { ActionResult, Redirection } from '@/actions/result';
import Link from 'next/link';
import { useActionState } from 'react';

/** The donors' sign-in, returning here. `signedInAs` is an account without staff access. */
export default function GroundSignIn({ signedInAs }: { signedInAs?: string }) {
  const [state, formAction, isPending] = useActionState<
    ActionResult<Redirection> | undefined,
    FormData
  >(handleSignIn, undefined);
  useActionRedirect(state, false);
  const emailError = selectFieldMessage(state, 'email');
  const passwordError = selectFieldMessage(state, 'password');
  const message =
    selectFormMessage(state) ??
    (signedInAs && `${signedInAs} does not have staff access. Sign in with a staff account.`);
  return (
    <form className="grid max-w-sm gap-3" action={formAction}>
      {message && !emailError && !passwordError && (
        <p className="text-danger-deep text-sm break-words" role="alert">
          {message}
        </p>
      )}
      <input type="hidden" name="redirect" value="/ground" />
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
        autoComplete="current-password"
        maxLength={128}
        error={passwordError}
      />
      <Link className="text-sm underline underline-offset-2" href="/reset-password">
        Forgot your password?
      </Link>
      <div>
        <button className={submitStyle} disabled={isPending} type="submit">
          {isPending ? 'Signing in…' : 'Sign in'}
        </button>
      </div>
    </form>
  );
}
