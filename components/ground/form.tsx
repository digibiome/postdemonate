'use client';
import { selectFormMessage } from '@/actions/form';
import type { GroundResult } from '@/actions/ground/types';
import { useActionState, type ReactNode } from 'react';

const buttonStyle = 'rounded px-3 py-2 text-sm leading-none disabled:opacity-50';
const primaryStyle = `${buttonStyle} bg-brand-500 text-white`;
const secondaryStyle = `${buttonStyle} border border-line-strong bg-control`;

type Props = {
  action: (previous: GroundResult | undefined, formData: FormData) => Promise<GroundResult>;
  /** The first button is the main one. A `mode` tells the action which was pressed. */
  buttons: { label: string; mode?: string }[];
  children?: ReactNode;
};

/** A staff form: shows what the action did, or asks again when it could notify real people. */
export default function GroundForm({ action, buttons, children }: Props) {
  const [state, formAction, isPending] = useActionState<GroundResult | undefined, FormData>(
    action,
    undefined,
  );
  const confirm = !isPending && state?.ok ? state.data?.confirm : undefined;
  const error = isPending ? undefined : selectFormMessage(state);

  return (
    <form className="grid gap-3" action={formAction}>
      {children}
      {confirm ? (
        <div
          className="grid gap-3 rounded border border-amber-500 bg-amber-50 p-3 dark:bg-amber-950"
          role="alert"
        >
          <p>
            {confirm.followers === 0
              ? 'This step can send notifications. Nobody is waiting for one right now.'
              : `This can notify up to ${confirm.followers} ${
                  confirm.followers === 1 ? 'person' : 'people'
                } on their own devices.`}
          </p>
          <input type="hidden" name="mode" value={confirm.mode} />
          <div>
            <button className={primaryStyle} name="confirmed" type="submit" value="yes">
              Go ahead
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {buttons.map(({ label, mode }, index) => (
            <button
              key={label}
              className={index === 0 ? primaryStyle : secondaryStyle}
              disabled={isPending}
              name={mode === undefined ? undefined : 'mode'}
              type="submit"
              value={mode}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <p className="text-sm empty:hidden" aria-live="polite">
        {isPending ? 'Working…' : state?.ok ? state.message : null}
      </p>
      {error && (
        <p className="text-danger-deep text-sm break-words" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
