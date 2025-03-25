'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import QR from '@/components/shared/qr';
import DonaidSmall from '@/libraries/graphics/donaidSmall';
import { Suspense, useEffect } from 'react';

function Footer() {
  const searchParams = useSearchParams();
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}/track/${searchParams.get('tag')}`;
  const home = `${process.env.NEXT_PUBLIC_HOMEPAGE_URL}`;
  useEffect(() => {
    // named function for cleanup
    function print() {
      window.print();
    }
    if (document.readyState === 'complete') {
      return print();
    }
    window.addEventListener('load', print);
    return () => window.removeEventListener('load', print);
  }, []);
  return (
    <footer className="grid gap-2 border-t border-dashed border-current py-4">
      <p>
        <Link href={home} className="ps-4 font-extrabold tracking-[-0.5]">
          <DonaidSmall className="me-[0.2em] inline-block h-[0.7em] w-auto align-baseline brightness-0 grayscale" />
          DonAid
        </Link>
        <Link className="ms-[0.2em] pe-4" href="/">
          Donation Tracker
        </Link>
      </p>
      <p className="px-4 text-sm">Scan the QR code or follow the link to track your donation</p>
      <Link href={url}>
        <QR url={url} className={'h-auto w-full px-4 brightness-0 grayscale'} />
        <span className="block px-4 text-sm">{url}</span>
      </Link>
    </footer>
  );
}
export default function ReceiptFooter() {
  return (
    <Suspense>
      <Footer />
    </Suspense>
  );
}
