'use client';
import DemoUnavailable from '@/components/demo/unavailable';
import DonationForm from '@/components/demo/donation/form';
import type { DemoJourneyMetadata } from '@/domain/demo';
import { ActionResult } from '@/domain/types';
import { handleDonate } from '@/actions/collection/donation';
import { DonateResponse } from '@/services/collection/types';
import Image from 'next/image';
import { useActionState } from 'react';

export default function Chris({ journey: site }: { journey: DemoJourneyMetadata | null }) {
  const [status, formAction, isPending] = useActionState<
    ActionResult<DonateResponse> | undefined,
    FormData
  >(handleDonate, undefined);
  if (site === null) return <DemoUnavailable />;
  return (
    <main className="grid grid-rows-[auto_auto_1fr] gap-y-px p-5 md:text-[1.25rem] lg:mx-auto lg:h-fit lg:max-w-[48ch] lg:self-center-safe lg:text-[1.5rem]">
      <Image
        src="/assets/sites/chris/hero.png"
        alt=""
        width={1080}
        height={720}
        className="aspect-video h-auto w-full rounded-md object-cover md:aspect-5/2"
      />
      <header className="bg-panel rounded-md px-5 py-4 md:px-10 md:py-7">
        <h1 className="font-black tracking-[0.05em] uppercase">Fun Run</h1>
        <p className="">11 Sep 2025 · MAEPS Serdang</p>
      </header>
      <article className="bg-panel grid grid-rows-[auto_1fr] rounded-md px-5 pt-4 md:px-10 md:pt-7">
        <h2 className="mb-[0.1em] font-black tracking-[0.05em] uppercase">Ticket booking</h2>
        <p className="opacity-75">
          For every ticket, RM25 goes to Education Outreach supporting volunteers tutoring for free
          in rural areas.
        </p>
        <aside className="bg-callout relative -mx-5 my-5 px-5 py-3 text-center text-white md:-mx-10 md:px-10 md:pt-5 md:pb-7">
          <p>
            In structure, this is a standard on-line fundraiser. Pay the participation fee, and
            you’ll receive your receipt and tracking QR code
          </p>
          <div className="absolute inset-x-0 top-full mx-auto size-[0.75em] -translate-y-1/2 -rotate-45 rounded-bl-xs bg-inherit"></div>
        </aside>
        <dl className="grid grid-cols-[1fr_auto]">
          <dt>1 half marathon ticket</dt>
          <dd className="text-end">RM 50.00</dd>
          <dt>Platform fee</dt>
          <dd className="text-end">RM 5.00</dd>
          <dt className="border-t-line-soft -mx-5 mt-4 border-t px-5 py-3 md:pb-7">Amount due</dt>
          <dd className="border-t-line-soft -mx-5 mt-4 border-t px-5 py-3 text-end font-semibold md:pb-7">
            RM 55.00
          </dd>
        </dl>
      </article>
      <DonationForm
        className="grid"
        demoKey={site.key}
        action={formAction}
        status={status}
        isPending={isPending}
      >
        <button
          className="rounded-md bg-[#FE8906] px-5 py-3 font-black tracking-[0.1em] text-white uppercase dark:text-black"
          type="submit"
          name="amount"
          value={site.amounts[0]}
        >
          Pay
        </button>
      </DonationForm>
    </main>
  );
}
