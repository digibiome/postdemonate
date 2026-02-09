import { cn } from '@/libraries/utilities';
import { QRCodeSVG } from 'qrcode.react';

export default function QR({
  className,
  url,
  invert = false,
}: {
  className?: string;
  url: string;
  invert?: boolean;
}) {
  return (
    <QRCodeSVG
      className={cn(className, invert && 'invert')}
      value={url}
      size={128}
      level={'H'}
      bgColor="transparent"
      imageSettings={{
        src: '/assets/donaid/donaid-qr-logo-bw.svg',
        width: 32,
        height: 32,
        excavate: true,
      }}
    />
  );
}
