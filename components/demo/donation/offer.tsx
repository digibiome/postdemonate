'use client';
import { cn } from '@sglara/cn';
import type { ReactNode, Ref } from 'react';

/** The pop-up that offers a donation over a shop's checkout. It starts open. */
export default function DonationOffer({
  ref,
  className,
  note,
  noteClassName,
  title,
  titleClassName,
  description,
  children,
}: {
  ref: Ref<HTMLDialogElement>;
  className?: string;
  /** Explains the demo, in the balloon above the offer. */
  note: string;
  noteClassName?: string;
  title: string;
  titleClassName?: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <dialog
      ref={ref}
      className={cn(
        'fixed inset-0 h-full w-full grid-rows-1 open:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:grid-rows-[1fr_auto_minmax(0,1fr)]',
        className,
      )}
      open
    >
      <button
        className="grid items-end text-white md:absolute md:inset-0 md:-z-10 md:col-span-full md:row-span-full"
        type="button"
        onClick={(event) => event.currentTarget.closest('dialog')?.close()}
      >
        <span className="md:sr-only">Close</span>
      </button>
      <aside
        className={cn(
          'bg-callout pointer-events-none absolute inset-x-0 col-[1/2] row-[1/2] self-end p-5 text-center text-stone-200 md:col-[2/3]',
          noteClassName,
        )}
      >
        <p>{note}</p>
        <div className="absolute inset-x-0 top-full mx-auto size-4 -translate-y-1/2 -rotate-45 rounded-bl-xs bg-inherit"></div>
      </aside>
      <section
        aria-labelledby="donate-title"
        className="dark:bg-panel grid bg-stone-200 p-5 text-center md:col-[2/3] md:row-[2/3] md:max-w-[36ch] md:pt-5 md:pb-3"
      >
        <h2 id="donate-title" className={titleClassName}>
          {title}
        </h2>
        <p className="text-ink-muted pt-3 pb-5 text-[1em]">{description}</p>
        {children}
      </section>
    </dialog>
  );
}
