'use client';
import { QRCodeSVG } from 'qrcode.react';
import { Suspense } from 'react';

export default function QR({ className, url }: { className?: string; url: string }) {
  return (
    <Suspense>
      <QRCodeSVG
        className={className}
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
    </Suspense>
  );
}