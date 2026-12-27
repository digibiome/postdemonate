import QR from '@/components/demo/donation/qr';
import { publicDemoUrl } from '@/libraries/url';
import Link from 'next/link';
import type { ReactNode } from 'react';

export type ReceiptProps = {
  tag: string;
  /** What was donated, or null when there is no such donation. */
  amount: number | null;
  /** For a receipt on a dark page. */
  invert?: boolean;
};

/** A shop's receipt, which ends with the QR code and link to follow the donation. */
export default function ReceiptFrame({
  tag,
  invert,
  message,
  children,
}: Omit<ReceiptProps, 'amount'> & {
  /** The shop's own words below the QR code. */
  message: string;
  children: ReactNode;
}) {
  const url = publicDemoUrl(`/donations/${tag}`);
  return (
    <article className="font-mono">
      {children}
      <footer className="grid gap-y-2 px-4 py-2 text-center">
        <p>
          <b>Postdonate</b> Donation Tracker
        </p>
        <figure className="relative mx-auto grid w-fit gap-y-2">
          <QR className="mx-auto size-[12em]" url={url} invert={invert} />
          <figcaption className="pt-2">
            <Link className="before:absolute before:inset-0" href={url}>
              {decodeURIComponent(tag)}
            </Link>
          </figcaption>
        </figure>
        <p className="text-[0.75em]">{message}</p>
      </footer>
    </article>
  );
}
