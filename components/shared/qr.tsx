'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';

type Props = {
  className?: string;
  url?: string;
};
export default function QR({ className, url }: Props) {
  if (!url) {
    url = usePathname();
  }
  return (
    <Link href={url}>
      <QRCodeSVG
        className={className}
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
    </Link>
  );
}
