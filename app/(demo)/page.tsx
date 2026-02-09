'use client';
import DonaidSmall from '@/components/graphics/donaidSmall';
import Menu from '@/components/demo/menu';
import { sites } from '@/components/demo/sites';
import { ActionResult } from '@/domain/types';
import { LustriaType } from '@/libraries/google-fonts';
import { DonateResponse, handleDonate } from '@/services/collection/donation';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import Image from 'next/image';
import { cn } from '@sglara/cn';
import Click from '@/components/graphics/click';
import QRCode from '@/components/graphics/qrCode';
import Table from '@/components/graphics/table';
import Next from '@/components/graphics/next';
import Minus from '@/components/graphics/minus';
import Plus from '@/components/graphics/plus';

export default function Home() {
  const [status, formAction, isPending] = useActionState<
    ActionResult<DonateResponse> | undefined,
    FormData
  >(handleDonate, undefined);
  const [active, setActive] = useState('mcgyver');
  return (
    <>
      <header className="z-20 col-span-2 grid grid-cols-2 gap-x-[inherit]">
        <h2 className="flex grow bg-stone-200 px-7 pt-6 pb-3">
          <a className="flex items-baseline gap-x-[0.2em] text-[1.25rem]" href="/">
            <b className="text-[#0000FF]">DonAid</b>
            <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
            Verify
          </a>
        </h2>
        <Menu className="self-start justify-self-end" />
      </header>
      <main className="z-10 bg-stone-200">
        <h1 className={`${LustriaType.className} px-7 text-3xl text-balance`}>
          Experience donation tracking first-hand
        </h1>
        <ol className="flex gap-4 px-7 text-sm leading-none">
          <li className="flex items-center gap-3 pt-4 pb-6">
            <figure className="flex items-center gap-2">
              <Click className="size-7 text-[#0000FF]" />
              <figcaption>
                Checkout
                <br />& donate
              </figcaption>
            </figure>
            <Next className="size-4" />
          </li>
          <li className="flex items-center gap-3 pt-4 pb-6">
            <figure className="flex items-center gap-2">
              <QRCode className="size-7 text-[#0000FF]" />
              <figcaption>
                Receive
                <br />a QR tag
              </figcaption>
            </figure>
            <Next className="size-4" />
          </li>
          <li className="flex items-center gap-3 pt-4 pb-6">
            <figure className="flex items-center gap-2">
              <Table className="size-7 text-[#0000FF]" />
              <figcaption>
                Track
                <br />
                progress
              </figcaption>
            </figure>
          </li>
        </ol>
        <h2 className="sr-only">Demo sites</h2>
        <ul>
          {sites.map((site) => (
            <li key={site.slug}>
              <details
                className="grid cursor-pointer border-t border-t-stone-300 px-7 py-4 hover:bg-linear-180 hover:from-stone-300/25"
                open={active === site.slug}
                onClick={(e) => {
                  if (e.target === e.currentTarget.firstElementChild) e.preventDefault();
                  setActive(site.slug);
                }}
              >
                <summary
                  className={cn(
                    'flex list-none items-center justify-between text-lg',
                    active === site.slug && 'font-medium',
                  )}
                >
                  {site.title}
                  {active === site.slug ? <Minus /> : <Plus />}
                </summary>
                <p className="grid pt-3 text-stone-500">{site.description}</p>
                <nav className="flex items-baseline gap-4 py-2">
                  <Link
                    className="rounded bg-[#0000FF] px-3.5 py-2 text-white"
                    href={`/${site.slug}`}
                  >
                    Start demo
                  </Link>
                  <form action={formAction}>
                    <input type="hidden" name="partnershipId" value={site.partnershipId} />
                    <input type="hidden" name="pointId" value={site.pointId} />
                    <input type="hidden" name="currency" value="MYR" />
                    <input type="hidden" name="amount" value={site.amount} />
                    <input type="hidden" name="timestamp" value={new Date().toString()} />
                    <input
                      type="hidden"
                      name="timezone"
                      value={Intl.DateTimeFormat().resolvedOptions().timeZone}
                    />
                    <button className="text-stone-500" disabled={isPending} type="submit">
                      {isPending ? 'Processing' : 'Skip to QR code'}
                    </button>
                    <output>{!isPending && status?.message}</output>
                  </form>
                </nav>
              </details>
            </li>
          ))}
        </ul>
      </main>
      {sites.map((site) => (
        <Image
          key={site.slug}
          alt=""
          src={`/assets/donaid/${site.slug}-start.jpg`}
          width={1080}
          height={720}
          className={cn(
            active !== site.slug && 'hidden',
            'fixed inset-0 z-0 row-span-full h-full w-full object-cover',
          )}
        />
      ))}
    </>
  );
}
