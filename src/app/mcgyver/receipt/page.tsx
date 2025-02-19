'use client';
import { useSearchParams } from 'next/navigation';
import DonaidSmall from '@/assets/graphics/donaidSmall';
import Image from 'next/image';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';

export default function Receipt() {
  const searchParams = useSearchParams();
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}/track/${searchParams.get('tag')}`;
  window.addEventListener('load', () => {
    window.print();
  });
  return (
    <main className="font-mono">
      <header className="grid gap-2 p-4">
        <div className="flex justify-center gap-2">
          <Image
            className="brightness-0 grayscale"
            src="/assets/mcgyver/mcgyver-logo.png"
            width={48}
            height={48}
            alt=""
          />
          <h2 className="text-3xl font-extrabold">McGyver</h2>
        </div>
        <p className="text-center">Mutiara Damansara</p>
      </header>
      <section className="grid border-t border-dashed border-current p-4 text-center">
        <p>Your order number is:</p>
        <p className="text-4xl" suppressHydrationWarning>
          {Math.floor(Math.random() * 999)}
        </p>
      </section>
      <section className="border-t border-dashed border-current p-4">
        <header className="flex justify-between">
          <p>Order list</p>
          <p>RM</p>
        </header>
        <ul>
          <li>
            <p className="flex justify-between">
              <span className="font-bold">McBurgher Set</span>
              <span>17.50</span>
            </p>
            <ul className="text-sm">
              <li>McBurgher Deluxe</li>
              <li>McGee Fries</li>
              <li>Cola Xero</li>
            </ul>
          </li>
          <li>
            <p className="flex justify-between">
              <span className="font-bold">McWhurries</span>
              <span>17.50</span>
            </p>
            <ul className="text-sm">
              <li>Mint · Medium</li>
            </ul>
          </li>
        </ul>
        <footer>
          <p className="flex justify-between">
            <span>SST (8%)</span>
            <span>1.92</span>
          </p>
          <p className="flex justify-between">
            <span>Donation</span>
            <span>0.08</span>
          </p>
          <p className="flex justify-between font-bold">
            <span>Total</span>
            <span>26.00</span>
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
