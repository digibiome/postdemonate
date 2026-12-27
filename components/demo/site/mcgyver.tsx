'use client';
import DemoUnavailable from '@/components/demo/unavailable';
import DonationForm, { DonateButton } from '@/components/demo/donation/form';
import DonationOffer from '@/components/demo/donation/offer';
import { MCGYVER_ORDER, type DemoJourneyMetadata } from '@/domain/demo';
import { displayAmount, withDecimals } from '@/libraries/money';
import Image from 'next/image';
import { useRef } from 'react';

export default function McGyver({ journey: site }: { journey: DemoJourneyMetadata | null }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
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
          <figure className="border-t-line flex gap-x-5 border-t p-5 md:p-10">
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
                {withDecimals(MCGYVER_ORDER.burgerSet)}
              </p>
              <ul className="text-ink-muted">
                <li>McBurgher Deluxe</li>
                <li>McGee Fries</li>
                <li>Cola Xero</li>
              </ul>
            </figcaption>
          </figure>
        </li>
        <li>
          <figure className="border-t-line flex gap-x-5 border-t p-5 md:p-10">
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
                {withDecimals(MCGYVER_ORDER.mcwhurries)}
              </p>
              <p className="text-ink-muted">Mint ⸱ Medium</p>
            </figcaption>
          </figure>
        </li>
      </ul>
      <p className="p-5 text-center md:grid md:grid-cols-[1fr_auto] md:justify-items-end md:gap-x-4 md:p-10">
        <span className="md:self-end">SST (8%) {withDecimals(MCGYVER_ORDER.sst)}</span>{' '}
        <b className="md:text-[1.25em]">Total {withDecimals(MCGYVER_ORDER.total)}</b>
        <button
          className="mt-3 block w-full rounded-xl bg-red-600 px-5 py-3 font-bold tracking-wide text-white md:col-2 md:row-[1/3] md:mt-0 md:w-auto md:min-w-[20ch] md:items-end md:py-4"
          type="button"
          onClick={() => dialogRef.current?.show()}
        >
          Checkout
        </button>
      </p>
      <DonationOffer
        ref={dialogRef}
        className="bg-black/50"
        note="At the checkout stage, they’re invited to donate. Try it now. Choose the amount you want to donate"
        title="Help babies on the lifeline"
        titleClassName="text-[1.25em] font-medium"
        description="We're raising $2.5 million to fund life support devices for the tiniest heroes."
      >
        <DonationForm demoKey={site.key} className="grid gap-y-3 font-medium">
          <fieldset>
            <legend className="sr-only">Round up donation</legend>
            <DonateButton
              className="w-full rounded-xl bg-red-600 px-5 py-3 text-white md:py-4"
              amount={site.amounts[0]}
            >
              Round up RM{displayAmount(site.amounts[0])}
            </DonateButton>
          </fieldset>
          <fieldset className="grid grid-cols-2 gap-x-3">
            <legend className="sr-only">Fixed donation</legend>
            {site.amounts.slice(1).map((amount) => (
              <DonateButton
                key={amount}
                className="border-line-strong rounded-xl border px-5 py-3 md:py-4"
                amount={amount}
              >{`RM${displayAmount(amount)}`}</DonateButton>
            ))}
          </fieldset>
        </DonationForm>
      </DonationOffer>
    </main>
  );
}
