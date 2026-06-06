'use client';
import DonaidSmall from '@/components/graphics/donaidSmall';
import Menu from '@/components/demo/menu';
import { sites } from '@/components/demo';
import { ActionResult } from '@/domain/types';
import { LustriaType } from '@/libraries/google-fonts';
import { handleDonate } from '@/services/collection/donation';
import { DonateResponse } from '@/services/collection/types';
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
      <header className="z-20 col-span-full row-1 grid grid-cols-2 gap-x-[inherit]">
        <h2 className="col-span-full flex grow rounded-t bg-stone-200 px-5 pt-5 pb-3 md:px-10 md:pt-10 lg:col-1 lg:px-7 lg:pt-6 xl:px-9 xl:pt-8 xl:pb-7">
          <a className="flex items-baseline gap-x-[0.2em] text-[1.25rem] xl:text-[2rem]" href="/">
            <b className="text-[#0000FF]">DonAid</b>
            <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
            Verify
          </a>
        </h2>
        <Menu className="self-start justify-self-end" />
      </header>
      <main className="z-10 col-span-full row-2 flex flex-col overflow-hidden rounded-b bg-stone-200 lg:col-1">
        <h1
          className={`${LustriaType.className} px-5 text-[1.5rem] text-balance md:px-10 md:text-[1.75rem] lg:px-7 xl:px-9 xl:text-[2.5rem]`}
        >
          Experience donation <br className="hidden xl:inline" />
          tracking first-hand
        </h1>
        <ol className="flex gap-2 overflow-x-auto px-5 pt-4 pb-6 text-[0.625rem] leading-none md:gap-4 md:px-10 md:pb-10 md:text-xs lg:px-7 xl:px-9 xl:pt-8 xl:pb-8 xl:text-base">
          <li className="flex items-center gap-3">
            <figure className="flex items-center gap-2 xl:gap-3">
              <Click className="size-5 text-[#0000FF] xl:size-7" />
              <figcaption>
                Checkout
                <br />& donate
              </figcaption>
            </figure>
            <Next className="size-4 text-stone-400" />
          </li>
          <li className="flex items-center gap-3">
            <figure className="flex items-center gap-2 xl:gap-3">
              <QRCode className="size-5 text-[#0000FF] xl:size-7" />
              <figcaption>
                Receive
                <br />a QR tag
              </figcaption>
            </figure>
            <Next className="size-4 text-stone-400" />
          </li>
          <li className="flex items-center gap-3">
            <figure className="flex items-center gap-2 xl:gap-3">
              <Table className="size-5 text-[#0000FF] xl:size-7" />
              <figcaption>
                Track
                <br />
                progress
              </figcaption>
            </figure>
          </li>
        </ol>
        <h2 className="sr-only">Demo sites</h2>
        <ul className="flex flex-1 flex-col overflow-auto pb-4">
          {sites.map((site) => (
            <li key={site.slug} className={cn('grid', active === site.slug ? 'flex-1' : '')}>
              <details
                className={cn(
                  'group grid grid-rows-[auto_1fr] border-t border-t-stone-300 transition-discrete details-content:hidden open:details-content:contents',
                  'hover:bg-linear-180 hover:from-stone-300/25',
                  'px-5 py-3 md:px-10 md:py-5 lg:px-7 xl:px-9 xl:py-6',
                  active !== site.slug && 'cursor-pointer',
                )}
                open={active === site.slug}
                onClick={(e) => {
                  if (e.target === e.currentTarget.firstElementChild) e.preventDefault();
                  setActive(site.slug);
                }}
              >
                <summary
                  className={cn(
                    'flex list-none items-center justify-between text-lg md:text-[1.25rem] xl:text-[1.45rem]',
                    active === site.slug ? 'font-medium' : 'text-stone-500',
                  )}
                >
                  {site.title}
                  {active === site.slug ? (
                    <Minus className="pointer-events-none" />
                  ) : (
                    <Plus className="pointer-events-none" />
                  )}
                </summary>
                <div className="grid grid-rows-[auto_1fr] self-stretch pt-2 xl:pt-4">
                  <p className="grid pb-3 leading-snug text-stone-500 md:pb-5 xl:pt-0 xl:pb-5 xl:text-lg">
                    {site.description}
                  </p>
                  <picture className="relative self-stretch lg:hidden">
                    <Image
                      src={`/assets/donaid/${site.slug}-start.jpg`}
                      alt=""
                      width={1080}
                      height={1080}
                      className="absolute inset-0 h-full w-full rounded object-cover"
                    />
                  </picture>
                  <nav className="flex items-baseline gap-4 py-2 md:pt-5 lg:pt-0 xl:self-start xl:text-lg">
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
                </div>
              </details>
            </li>
          ))}
        </ul>
      </main>
      <div className="pointer-events-none sticky top-0 z-10 col-2 row-span-full -my-6 -ms-12 -me-6 hidden h-screen mask-radial-from-10% mask-circle mask-radial-at-center mix-blend-multiply lg:grid">
        <span className="bg-black/90 mask-radial-from-10% mask-circle mask-radial-at-center"></span>
      </div>
      <aside className="sticky top-0 z-10 col-2 row-span-full -my-6 hidden h-screen place-items-center pe-4 mix-blend-lighten lg:grid">
        <video
          onClick={(e) => {
            if (e.target instanceof HTMLVideoElement) {
              if (e.currentTarget.paused) e.currentTarget.play();
              else e.currentTarget.pause();
            }
          }}
          className="h-auto w-3/4"
          width={1080}
          height={1080}
          playsInline
          autoPlay
          loop
          muted
        >
          <source src="/assets/donaid/process.mp4" type="video/mp4" />
        </video>
      </aside>
      {sites.map((site) => (
        <Image
          key={site.slug}
          alt=""
          src={`/assets/donaid/${site.slug}-start.jpg`}
          width={1080}
          height={720}
          preload={true}
          className={cn(
            active !== site.slug ? 'opacity-0' : 'opacity-100',
            'pointer-events-none fixed inset-0 z-0 row-span-full h-full w-full object-cover transition-opacity',
          )}
        />
      ))}
    </>
  );
}
