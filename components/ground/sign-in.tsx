'use client';
import { selectFormMessage } from '@/actions/form';
import { handleGroundSignIn } from '@/actions/ground/session';
import Field, { submitStyle } from '@/components/activate/field';
import type { ActionResult } from '@/actions/result';
import { useActionState } from 'react';

export default function GroundSignIn() {
  const [state, formAction, isPending] = useActionState<ActionResult | undefined, FormData>(
    handleGroundSignIn,
    undefined,
  );
  const message = selectFormMessage(state);
  return (
    <form className="grid max-w-sm gap-3" action={formAction}>
      {message && (
        <p className="text-danger-deep text-sm" role="alert">
          {message}
        </p>
      )}
      <Field label="Username" name="username" autoComplete="username" maxLength={128} />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        maxLength={256}
      />
      <div>
        <button className={submitStyle} disabled={isPending} type="submit">
          {isPending ? 'Signing in…' : 'Sign in'}
        </button>
      </div>
    </form>
  );
}
