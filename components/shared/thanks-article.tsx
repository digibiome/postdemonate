import Link from 'next/link';
import DonaidSmall from '@/libraries/graphics/donaidSmall';
import { QRCodeSVG } from 'qrcode.react';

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
    <article className={className}>
      <header className="inline-flex px-2 pt-2 text-xl">
        <Link href={home} className="py-2 ps-4 font-extrabold tracking-[-0.5] text-blue-700">
          <DonaidSmall className="me-[0.2em] inline-block h-[0.7em] w-auto align-baseline" />
          DonAid
        </Link>
        <Link className="ms-[0.2em] py-2 pe-4" href="/">
          Donation Tracker
        </Link>
      </header>
      <QRCodeSVG
        className="h-auto w-full px-6"
        value={url}
        size={128}
        level={'H'}
        bgColor="transparent"
        imageSettings={{
          src: '/assets/sites/donaid/donaid-qr-logo.svg',
          width: 32,
          height: 32,
          excavate: true,
        }}
      />
      <Link className="block px-6 py-4 text-sm text-stone-500" href={url}>
        {url}
      </Link>
      <footer className="rounded-b bg-gradient-to-r from-[#0000FF] to-[#00FFD4] px-6 py-2 text-center font-extrabold text-white">
        See the money arrive
      </footer>
    </article>
  );
}
