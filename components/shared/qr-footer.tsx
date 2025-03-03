'use client';

import DonaidSmall from '@/sources/graphics/donaidSmall';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';

export default function QR() {
  const searchParams = useSearchParams();
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}/track/${searchParams.get('tag')}`;
  return (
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
  );
}
