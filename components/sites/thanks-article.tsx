import Link from 'next/link';
import DonaidSmall from '@/components/graphics/donaidSmall';
import { QRCodeSVG } from 'qrcode.react';
import clsx from 'clsx';
import { WorkSansType } from '@/libraries/fonts';

export default function ThanksArticle({
  home,
  url,
  className,
}: {
  home: string;
  url: string;
  className?: string;
}) {
  return (
    <div className={clsx(className, WorkSansType.className, '@container')}>
      <article className="rounded-xl @lg:mx-auto grid @lg:max-w-lg @lg:grid-cols-[auto_1fr_auto] @lg:grid-rows-2">
        <header className="inline-flex items-baseline gap-1 px-6 pt-3 pb-2 @lg:pb-0 justify-center @lg:justify-start @lg:col-[2] @lg:row-[1] bg-stone-100 rounded-t-xl rounded-b-xl @lg:rounded-tr-none @lg:rounded-b-none">
          <Link href={home} className="font-extrabold tracking-[-0.5] text-blue-700 inline-flex items-baseline gap-1">
            <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
            DonAid
          </Link>
          <Link className="" href="/">
            Donation Tracker
          </Link>
        </header>
        <QRCodeSVG
          className="h-auto w-full p-6 @lg:p-3 @lg:col-[1] @lg:row-[1/3] @lg:h-full bg-stone-100 rounded-xl"
          value={url}
          size={128}
          level={'H'}
          bgColor="transparent"
          imageSettings={{
            src: '/assets/donaid/donaid-qr-logo.svg',
            width: 32,
            height: 32,
            excavate: true,
          }}
        />
        <Link className="text-stone-500 @lg:col-[2] @lg:row-[2] px-6 py-3 bg-stone-100 rounded-t-xl @lg:rounded-bl-xl @lg:rounded-t-none font-mono text-xs" href={url}>
          {url}
        </Link>
        <footer className="rounded-b-xl bg-gradient-to-r @lg:rounded-r-xl @lg:rounded-bl-none from-[#0000FF] to-[#00FFD4] px-6 pt-2 pb-3 text-center font-semibold text-white @lg:col-[3] @lg:row-[1/3] @lg:text-xs @lg:[writing-mode:sideways-lr] @lg:py-2 @lg:px-6">
          See the money arrive
        </footer>
      </article>
    </div>
  );
}
