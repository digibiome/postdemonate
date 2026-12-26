import type { ComponentProps } from 'react';

const inputStyle =
  'h-10 w-full rounded border border-stone-300 bg-stone-50 px-3 tracking-normal focus:outline-2 focus:-outline-offset-2 focus:outline-current/75';

export const submitStyle =
  'bg-brand-500 rounded px-4 py-2 text-base leading-none font-normal tracking-normal text-white disabled:opacity-50';

export default function Field({
  label,
  name,
  error,
  ...input
}: { label: string; name: string; error?: string } & ComponentProps<'input'>) {
  return (
    <div className="grid gap-1.5">
      <label className="text-sm" htmlFor={name}>
        {label}
      </label>
      <input
        className={inputStyle}
        id={name}
        name={name}
        required
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? `${name}-error` : undefined}
        {...input}
      />
      {error && (
        <p id={`${name}-error`} className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
