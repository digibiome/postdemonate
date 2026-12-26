'use client';
import DemoUnavailable from '@/components/demo/unavailable';
import DonationForm from '@/components/demo/donation/form';
import { MCGYVER_FIXED_AMOUNTS, MCGYVER_ORDER, type DemoJourneyMetadata } from '@/domain/demo';
import { ActionResult } from '@/domain/types';
import { handleDonate } from '@/actions/collection/donation';
import { displayAmount } from '@/libraries/money';
import { DonateResponse } from '@/services/collection/types';
import Image from 'next/image';
import { useActionState, useRef } from 'react';

export default function McGyver({ journey: site }: { journey: DemoJourneyMetadata | null }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [status, formAction, isPending] = useActionState<
    ActionResult<DonateResponse> | undefined,
    FormData
  >(handleDonate, undefined);
  if (site === null) return <DemoUnavailable />;
  return (
    <main className="grid grid-rows-[auto_minmax(0,1fr)] md:text-[1.25rem] lg:text-[1.5rem]">
      <header className="grid grid-cols-[1fr_10fr_1fr] items-center px-5 py-3 md:px-10 md:py-7">
        <h2>
          <Image
            className="md:size-9"
            src="/assets/sites/mcgyver/mcgyver-logo.png"
            width={56}
            height={56}
            alt=""
          />
          <span className="sr-only">McGyver</span>
        </h2>
        <h1 className="text-center">Order list</h1>
        <p className="text-end">RM</p>
      </header>
      <ul>
        <li>
          <figure className="flex gap-x-5 border-t border-t-stone-300 p-5 md:p-10">
            <Image
              className="h-24 w-24"
              src="/assets/sites/mcgyver/mcburgher.png"
              width={200}
              height={200}
              alt=""
            />
            <figcaption className="grow">
              <p className="flex justify-between">
                <b>McBurgher Set</b>
                {displayAmount(MCGYVER_ORDER.burgerSet).toFixed(2)}
              </p>
              <ul className="text-stone-500">
                <li>McBurgher Deluxe</li>
                <li>McGee Fries</li>
                <li>Cola Xero</li>
              </ul>
            </figcaption>
          </figure>
        </li>
        <li>
          <figure className="flex gap-x-5 border-t border-t-stone-300 p-5 md:p-10">
            <Image
              className="h-24 w-24"
              src="/assets/sites/mcgyver/mcwhurries.png"
              width={200}
              height={200}
              alt=""
            />
            <figcaption className="grow">
              <p className="flex justify-between">
                <b>Mint McWhurries</b>
                {displayAmount(MCGYVER_ORDER.mcwhurries).toFixed(2)}
              </p>
              <p className="text-stone-500">Mint ⸱ Medium</p>
            </figcaption>
          </figure>
        </li>
      </ul>
      <p className="p-5 text-center md:grid md:grid-cols-[1fr_auto] md:justify-items-end md:gap-x-4 md:p-10">
        <span className="md:self-end">SST (8%) {displayAmount(MCGYVER_ORDER.sst).toFixed(2)}</span>{' '}
        <b className="md:text-[1.25em]">Total {displayAmount(MCGYVER_ORDER.total).toFixed(2)}</b>
        <button
          className="mt-3 block w-full rounded-xl bg-red-600 px-5 py-3 font-bold tracking-wide text-white md:col-2 md:row-[1/3] md:mt-0 md:w-auto md:min-w-[20ch] md:items-end md:py-4"
          type="button"
          onClick={() => dialogRef.current?.show()}
        >
          Checkout
        </button>
      </p>
      <dialog
        ref={dialogRef}
        className="fixed inset-0 h-full w-full grid-rows-1 bg-black/50 open:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:grid-rows-[1fr_auto_minmax(0,1fr)]"
        open
      >
        <button
          className="grid items-end text-white md:absolute md:inset-0 md:-z-10 md:col-span-full md:row-span-full"
          type="button"
          onClick={() => dialogRef.current?.close()}
        >
          <span className="md:sr-only">Close</span>
        </button>
        <aside className="pointer-events-none absolute inset-x-0 col-[1/2] row-[1/2] self-end bg-stone-800 p-5 text-center text-stone-200 md:col-[2/3]">
          <p>
            At the checkout stage, they’re invited to donate. Try it now. Choose the amount you want
            to donate
          </p>
          <div className="absolute inset-x-0 top-full mx-auto size-4 -translate-y-1/2 -rotate-45 rounded-bl-xs bg-inherit"></div>
        </aside>
        <section
          aria-labelledby="donate-title"
          className="grid bg-stone-200 p-5 text-center md:col-[2/3] md:row-[2/3] md:max-w-[36ch] md:pt-5 md:pb-3"
        >
          <h2 id="donate-title" className="text-[1.25em] font-medium">
            Help babies on the lifeline
          </h2>
          <p className="pt-3 pb-5 text-[1em] text-stone-500">
            We're raising $2.5 million to fund life support devices for the tiniest heroes.
          </p>
          <DonationForm
            action={formAction}
            demoKey={site.key}
            isPending={isPending}
            status={status}
            className="grid gap-y-3 font-medium"
          >
            <fieldset>
              <legend className="sr-only">Round up donation</legend>
              <button
                className="w-full rounded-xl bg-red-600 px-5 py-3 text-white md:py-4"
                disabled={isPending}
                name="amount"
                type="submit"
                value={site.defaultAmount}
              >
                {isPending ? '...' : 'Round up RM0.08'}
              </button>
            </fieldset>
            <fieldset className="grid grid-cols-2 gap-x-3">
              <legend className="sr-only">Fixed donation</legend>
              {MCGYVER_FIXED_AMOUNTS.map((amount) => (
                <button
                  key={amount}
                  className="rounded-xl border border-stone-400 px-5 py-3 md:py-4"
                  disabled={isPending}
                  name="amount"
                  type="submit"
                  value={amount}
                >
                  {isPending ? '...' : `RM${displayAmount(amount)}`}
                </button>
              ))}
            </fieldset>
          </DonationForm>
        </section>
      </dialog>
    </main>
  );
}
