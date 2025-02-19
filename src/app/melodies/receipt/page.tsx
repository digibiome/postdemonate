'use client';
import { useSearchParams } from 'next/navigation';
import DonaidSmall from '@/assets/graphics/donaidSmall';
import Image from 'next/image';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { CormorantType } from '@/assets/fonts';

export default function Receipt() {
  const searchParams = useSearchParams();
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}/track/${searchParams.get('tag')}`;
  window.addEventListener('load', () => {
    window.print();
  });
  return (
    <main>
      <header className="p-4 text-end">
        Table <span className="align-top text-6xl font-extralight">69</span>
      </header>
      <section className="grid grid-rows-[1fr_auto] border-t border-dashed border-current p-4 text-center uppercase">
        <Image
          className="-z-10 col-[1] row-[1/-1] h-[42rem] w-full object-cover brightness-125 grayscale"
          src="/assets/melodies/gala-hero.jpg"
          width={720}
          height={240}
          alt=""
        />
        <div className="col-[1] row-[1]">
          <h1 className={`${CormorantType.className} pt-4 text-2xl`}>Melodies for Meals</h1>
          <p>Charity Gala</p>
          <p className="pt-2 text-xs text-stone-500">21 March 2025 · Saturday</p>
          <p className="pb-4 text-xs text-stone-500">StarHill Banquet, KL</p>
        </div>
      </section>
      <footer className="grid gap-2 border-t border-dashed border-current py-4">
        <p>
          <Link
            href={`${process.env.PUBLIC_NEXT_HOME_URL}`}
            className="ps-4 font-extrabold tracking-[-0.5]"
          >
            <DonaidSmall className="me-[0.2em] inline-block h-[0.7em] w-auto align-baseline brightness-0 grayscale" />
            DonAid
          </Link>
          <Link className="ms-[0.2em] pe-4" href="/">
            Donation Tracker
          </Link>
        </p>
        <p className="px-4 text-sm">Scan the QR code or follow the link to track your donation</p>
        <QRCodeSVG
          className="h-auto w-full px-4 brightness-0 grayscale"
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
        <Link className="block px-4 text-sm" href={url}>
          {url}
        </Link>
      </footer>
    </main>
  );
}
