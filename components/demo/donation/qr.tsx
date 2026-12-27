import { cn } from '@sglara/cn';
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
  // Dark mode uses a white tile: some scanners reject light-on-dark codes.
  return (
    <QRCodeSVG
      className={cn('dark:bg-white dark:p-[0.75em]', className, invert && 'invert dark:invert-0')}
      value={url}
      size={128}
      level={'H'}
      bgColor="transparent"
      imageSettings={{
        src: '/assets/postdonate/postdonate-qr-logo-bw.svg',
        width: 32,
        height: 32,
        excavate: true,
      }}
    />
  );
}
