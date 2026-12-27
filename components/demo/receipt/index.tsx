'use client';

import Menu from '@/components/shared/menu';
import SiteReceipt from '@/components/demo/receipt/site';
import type { ShopKey } from '@/components/demo/shops';
import type { DemoJourneyMetadata } from '@/domain/demo';
import { printReceipt } from '@/components/demo/receipt/print';
import PostdonateSmall from '@/components/graphics/postdonateSmall';
import Print from '@/components/graphics/print';
import { LustriaType } from '@/libraries/google-fonts';
import { cn } from '@sglara/cn';
import Image from 'next/image';
import Link from 'next/link';

export default function ReceiptPreview({
  shop,
  site,
  tag,
  amount,
}: {
  shop: ShopKey;
  site: DemoJourneyMetadata;
  tag: string;
  amount: number | null;
}) {
  return (
    <>
      <header>
        <h1 className="flex p-5 md:p-10 lg:px-13 lg:pt-12 lg:pb-0 xl:px-15 xl:pt-14">
          <Link
            className="flex items-baseline gap-x-[0.2em] text-[1.25rem] xl:text-[2rem]"
            href="/"
          >
            <b>Postdonate</b>
            <PostdonateSmall
              className="inline-block h-[0.7em] w-auto align-baseline"
              fill="white"
            />
            Demo
          </Link>
        </h1>
        <Menu floating className="bg-transparent text-stone-200" />
      </header>
      <main className="grid grid-rows-[auto_minmax(0,1fr)] px-5 md:px-10 lg:mx-auto lg:mb-16 lg:max-w-4xl lg:grid-cols-[auto_1fr] lg:grid-rows-[1fr_auto_1fr] lg:gap-x-12 xl:mb-20">
        <h2 className={cn(LustriaType.className, 'pb-2 text-[1.75rem] md:text-[2rem] lg:self-end')}>
          {site.title}
        </h2>
        <figure className="-mx-3 -mt-8 grid grid-rows-1 pb-5 lg:contents">
          <div className="h-0 min-h-full overflow-y-auto mask-y-from-[calc(100%-4rem)] mask-y-to-100% py-8 md:text-xl lg:col-1 lg:row-[1/4] lg:grid lg:max-w-[32ch] lg:items-center-safe lg:text-[0.85rem]">
            <SiteReceipt shop={shop} tag={tag} amount={amount} invert />
          </div>
          <figcaption className="text-center md:text-[1.5rem] lg:pt-4 lg:pb-8 lg:text-start lg:text-[1.25rem] lg:leading-[1.4]">
            {site.receipt}
          </figcaption>
        </figure>
        <nav className="flex flex-row-reverse gap-x-2 pb-8 md:pb-12 lg:justify-end lg:gap-x-4 lg:self-start">
          <Link
            className="bg-brand-500 grow rounded px-5 py-3 text-center font-medium md:text-[1.25rem] lg:grow-0 lg:text-base"
            href={`/donations/${tag}`}
          >
            View tracking
          </Link>
          <Link
            className="inline-flex items-center rounded border border-current p-2 md:px-5"
            href={`/${shop}/print/${tag}`}
            onClick={(event) => {
              event.preventDefault();
              printReceipt(`/${shop}/print/${tag}`);
            }}
          >
            <Print />
            <span className="sr-only">Print</span>
          </Link>
        </nav>
        <Image
          className="fixed inset-0 -z-10 h-full w-full object-cover opacity-25"
          src={`/assets/postdonate/${shop}-start.jpg`}
          alt=""
          width={1080}
          height={720}
        />
      </main>
    </>
  );
}
