'use client';
import DemoUnavailable from '@/components/demo/unavailable';
import DonationForm from '@/components/demo/donation/form';
import type { DemoJourneyMetadata } from '@/domain/demo';
import { ActionResult } from '@/domain/types';
import { handleDonate } from '@/actions/collection/donation';
import { DonateResponse } from '@/services/collection/types';
import Image from 'next/image';
import { useActionState } from 'react';

export default function Besco({ journey: site }: { journey: DemoJourneyMetadata | null }) {
  const [status, formAction, isPending] = useActionState<
    ActionResult<DonateResponse> | undefined,
    FormData
  >(handleDonate, undefined);
  if (site === null) return <DemoUnavailable />;
  return (
    <main className="grid grid-rows-[auto_minmax(0,1fr)] md:text-[1.25rem] lg:text-[1.5rem]">
      <header className="flex items-center justify-between px-5 py-3 md:px-10 md:py-7">
        <h2>
          <Image
            className="w-auto md:h-7 dark:box-content dark:rounded dark:bg-white dark:px-2 dark:py-1"
            src="/assets/sites/besco/besco-logo.png"
            width={196}
            height={48}
            alt=""
          />
          <span className="sr-only">Besco</span>
        </h2>
        <p className="text-end">RM</p>
      </header>
      <ul>
        <li>
          <figure className="border-t-line flex gap-x-5 border-t p-5 md:p-10">
            <Image
              className="size-24 object-contain xl:size-36"
              src="/assets/sites/besco/bread.png"
              width={200}
              height={200}
              alt=""
            />
            <figcaption className="grow">
              <p className="flex justify-between">
                <b>Breadwinner Loaf</b>
                4.49
              </p>
              <p className="text-ink-muted mt-0.5">Regular · 500g</p>
            </figcaption>
          </figure>
        </li>
        <li>
          <figure className="border-t-line flex gap-x-5 border-t p-5 md:p-10">
            <Image
              className="size-24 object-contain xl:size-36"
              src="/assets/sites/besco/butter.png"
              width={200}
              height={200}
              alt=""
            />
            <figcaption className="grow">
              <p className="flex justify-between">
                <b>Bigg’s Butter</b>
                4.19
              </p>
              <p className="text-ink-muted mt-0.5">Salted · 250g</p>
            </figcaption>
          </figure>
        </li>
        <li>
          <figure className="bg-brand-300/10 lg:bg-brand-300/10 border-t-line grid grid-cols-[auto_1fr] grid-rows-2 gap-x-5 border-t px-5 pt-5 md:bg-transparent md:px-10 md:py-10 lg:grid-cols-[auto_auto_1fr_auto] lg:grid-rows-[auto_1fr]">
            <Image
              className="col-1 row-[1/3] size-24 object-contain xl:size-36"
              src="/assets/sites/besco/bottle.png"
              width={200}
              height={200}
              alt=""
            />
            <figcaption className="contents grow">
              <p className="col-2 row-1 flex justify-between self-end lg:contents">
                <b className="lg:col-2 lg:row-1">Verdant Drinking Water</b>
                <span className="lg:col-4 lg:row-1">4.19</span>
              </p>
              <p className="text-ink-muted col-2 row-2 mt-1 lg:self-start">
                <span className="bg-brand-300 inline-block rounded-xs px-2 pt-px pb-0.5 text-white dark:text-black">
                  Hopewell Campaign
                </span>{' '}
                500mL
              </p>
              <aside className="bg-callout pointer-events-none relative col-[1/3] row-3 -mx-5 mt-5 p-5 text-center text-stone-200 md:mx-auto md:mt-10 md:max-w-[36ch] lg:col-3 lg:row-[1/3] lg:mx-0 lg:mt-0 lg:self-start lg:text-[0.75em] xl:text-[0.85em]">
                <p>
                  The customer has chosen Verdant Water, on the promise that Verdant will support
                  the charity.
                </p>
                <div className="absolute inset-x-0 top-0 mx-auto size-4 -translate-y-1/2 rotate-45 rounded-tl-xs bg-inherit lg:end-auto lg:top-[1.25em] lg:-translate-x-1/2 lg:translate-y-0 lg:-rotate-45 lg:rounded-tl-none lg:rounded-bl-xs"></div>
              </aside>
            </figcaption>
          </figure>
        </li>
      </ul>
      <DonationForm
        action={formAction}
        demoKey={site.key}
        isPending={isPending}
        status={status}
        className="p-5 text-center md:grid md:grid-cols-[1fr_auto] md:justify-items-end md:gap-x-4 md:p-10"
      >
        <p className="inline md:self-end">SST (8%) 1.03</p>
        <button
          className="bg-brand-500 mt-3 block w-full rounded-xl px-5 py-3 font-bold tracking-wide text-white md:col-2 md:row-[1/3] md:mt-0 md:w-auto md:min-w-[20ch] md:items-end md:py-4"
          disabled={isPending}
          name="amount"
          type="submit"
          value={site.amounts[0]}
        >
          {isPending ? '...' : 'Pay RM 13.90'}
        </button>
      </DonationForm>
    </main>
  );
}
