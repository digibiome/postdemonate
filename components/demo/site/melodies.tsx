'use client';
import DemoUnavailable from '@/components/demo/unavailable';
import DonationForm from '@/components/demo/donation/form';
import type { DemoJourneyMetadata } from '@/domain/demo';
import { ActionResult } from '@/domain/types';
import { LustriaType } from '@/libraries/google-fonts';
import { handleDonate } from '@/actions/collection/donation';
import { DonateResponse } from '@/services/collection/types';
import Image from 'next/image';
import { useActionState } from 'react';

export default function Melodies({ journey: site }: { journey: DemoJourneyMetadata | null }) {
  const [status, formAction, isPending] = useActionState<
    ActionResult<DonateResponse> | undefined,
    FormData
  >(handleDonate, undefined);
  if (site === null) return <DemoUnavailable />;
  return (
    <main className="grid grid-cols-1 grid-rows-1 text-center md:text-[1.15rem]">
      <header className="col-1 row-[1/3] grid min-h-[40vh] lg:col-[1/3] lg:row-1">
        <Image
          className="col-1 row-1 h-0 min-h-full w-full object-cover dark:brightness-[0.35]"
          src="/assets/sites/melodies/gala-hero.jpg"
          alt=""
          width={1080}
          height={720}
        />
        <hgroup className="col-1 row-1 px-5 pt-9 pb-5 text-center uppercase md:px-10 md:pt-12 md:pb-10 md:text-[1.15em]">
          <h1 className={`${LustriaType.className} tracking-[0.3em] opacity-90`}>
            Melodies For Meals
          </h1>
          <p className="text-[0.75em]/[1] tracking-[0.25em] opacity-75">Charity Gala</p>
        </hgroup>
      </header>
      <article className="relative col-1 row-[2/4] grid p-5 md:p-10 lg:col-[2/4] lg:row-1 lg:max-w-[36ch] lg:self-center-safe">
        <aside className="bg-callout relative p-5 text-white md:px-10 lg:text-[0.85em]">
          <p>
            The organisers are committing to send RM 75 to the orchestra fund, for every table sold
          </p>
          <div className="absolute inset-x-0 top-full mx-auto size-2.5 -translate-y-1/2 -rotate-45 rounded-bl-xs bg-inherit"></div>
        </aside>
        <div className="bg-panel grid">
          <h2 className="border-b-line/50 border-b px-5 py-3 text-[0.8em]/3 tracking-[0.25em] uppercase md:px-10 md:py-5">
            Order summary
          </h2>
          <p className="flex justify-between px-5 pt-4 pb-1 md:px-10">
            1 Charity Gala Seat <span>RM 150.00</span>
          </p>
          <p className="px-5 pb-3 text-start text-[0.75em]/[1] italic opacity-80 md:px-10 md:pb-5">
            50% of the sales goes to KL Orchestra
          </p>
          <p className="flex justify-between px-5 md:px-10">
            Subtotal <span>RM 150.00</span>
          </p>
          <p className="flex justify-between px-5 md:px-10">
            SST (8%) <span>RM 12.00</span>
          </p>
          <p className="flex justify-between px-5 py-3 md:px-10 md:pt-5 md:pb-6">
            Total <span>RM 162.00</span>
          </p>
        </div>
        <DonationForm
          demoKey={site.key}
          action={formAction}
          status={status}
          isPending={isPending}
          className="grid"
        >
          <button
            className="bg-brand-300 mt-3 px-5 py-4 text-[1.15em]/[1] font-medium text-white dark:text-black"
            type="submit"
            name="amount"
            value={site.amounts[0]}
            disabled={isPending}
          >
            {isPending ? '...' : 'Make payment'}
          </button>
        </DonationForm>
      </article>
    </main>
  );
}
