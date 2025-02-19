'use client';
import { useSearchParams } from 'next/navigation';
import DonaidSmall from '@/assets/graphics/donaidSmall';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { LalezarType } from '@/assets/fonts';

export default function Receipt() {
  const searchParams = useSearchParams();
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}/track/${searchParams.get('tag')}`;
  window.addEventListener('load', () => {
    window.print();
  });
  return (
    <main className="font-mono">
      <header className="grid p-4 text-center">
        <h1 className={`${LalezarType.className} text-4xl leading-none uppercase`}>Moonbucks</h1>
        <p className="tracking-widest uppercase">Bukit Bintang</p>
      </header>
      <section className="border-t border-dashed border-current p-4">
        <header className="flex justify-between">
          <p suppressHydrationWarning>Order #{Math.floor(Math.random() * 999)}</p>
          <p>RM</p>
        </header>
        <ul>
          <li>
            <p className="flex justify-between">
              <span className="font-bold">Latte</span>
              <span>12.90</span>
            </p>
            <ul className="text-sm">
              <li>Hot · Regular</li>
            </ul>
          </li>
          <li>
            <p className="flex justify-between">
              <span className="font-bold">Red Velvet</span>
              <span>8.50</span>
            </p>
            <ul className="text-sm">
              <li>1 piece</li>
            </ul>
          </li>
          <li>
            <p className="flex justify-between">
              <span className="font-bold">Points donation</span>
              <span>0.20</span>
            </p>
            <ul className="text-sm">
              <li>200 points · Luna Campaign</li>
            </ul>
          </li>
        </ul>
        <footer>
          <p className="flex justify-between">
            <span>SST (8%)</span>
            <span>1.71</span>
          </p>
          <p className="flex justify-between font-bold">
            <span>Total</span>
            <span>23.30</span>
          </p>
        </footer>
      </section>
      <footer className="grid gap-2 border-t border-dashed border-current py-4">
        <p>
          <Link
            href={`${process.env.NEXT_PUBLIC_HOME_URL}`}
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
