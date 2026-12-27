'use client';
import { QRCodeSVG } from 'qrcode.react';
import { Suspense } from 'react';

export default function QR({ className, url }: { className?: string; url: string }) {
  return (
    <Suspense fallback={<p className="grid aspect-square grid-cols-1 place-items-center">...</p>}>
      <QRCodeSVG
        className={`${className} dark:bg-white dark:p-1 print:grayscale-100`}
        value={url}
        size={128}
        level={'H'}
        bgColor="transparent"
        imageSettings={{
          src: '/assets/postdonate/postdonate-qr-logo.svg',
          width: 32,
          height: 32,
          excavate: true,
        }}
      />
    </Suspense>
  );
}
