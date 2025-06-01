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
      <article className="grid rounded-xl @lg:mx-auto @lg:max-w-2xl @lg:grid-cols-[auto_minmax(27ch,1fr)_auto] @lg:grid-rows-2">
        <header className="inline-flex items-baseline justify-center gap-1 rounded-t-xl rounded-b-xl bg-stone-100 px-6 pt-3 pb-2 @lg:col-[2] @lg:row-[1] @lg:justify-start @lg:rounded-tr-none @lg:rounded-b-none @lg:pb-0">
          <Link
            href={home}
            className="inline-flex items-baseline gap-1 font-extrabold tracking-[-0.5] text-blue-700"
          >
            <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
            DonAid
          </Link>
          <Link className="" href="/">
            Donation Tracker
          </Link>
        </header>
        <QRCodeSVG
          className="h-auto w-full rounded-xl bg-stone-100 p-6 @lg:col-[1] @lg:row-[1/3] lg:h-full @lg:w-auto @lg:p-3"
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
        <Link
          className="rounded-t-xl bg-stone-100 px-6 py-3 font-mono text-xs text-stone-500 @lg:col-[2] @lg:row-[2] @lg:w-0 @lg:min-w-full @lg:rounded-t-none @lg:break-all @lg:rounded-bl-xl"
          href={url}
        >
          {url}
        </Link>
        <footer className="rounded-b-xl bg-gradient-to-r @lg:bg-gradient-to-b from-[#0000FF] to-[#00FFD4] px-6 pt-2 pb-3 text-center font-semibold text-white @lg:col-[3] @lg:row-[1/3] @lg:rounded-r-xl @lg:rounded-bl-none @lg:px-2 @lg:py-2 @lg:text-xs @lg:[writing-mode:sideways-lr]">
          See the money arrive
        </footer>
      </article>
    </div>
  );
}
