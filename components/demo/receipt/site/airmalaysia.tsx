import QR from '@/components/demo/donation/qr';
import { cn } from '@sglara/cn';
import Link from 'next/link';
import { publicDemoUrl } from '@/libraries/url';
export default function AirMalaysiaReceipt({
  className,
  tag,
  invert = false,
}: {
  className?: string;
  tag: string;
  invert?: boolean;
}) {
  const url = publicDemoUrl(`/donations/${tag}`);
  return (
    <article className={cn('font-mono', className)}>
      <header>
        <p className="flex justify-between border-b border-dashed border-b-current px-4 py-2">
          <b>AirMalaysia</b> Receipt
        </p>
      </header>
      <ul className="grid gap-y-2 px-4 pt-2">
        <li className="flex justify-between">
          <b>Fare</b>
          RM771.00
        </li>
        <li className="flex justify-between">
          <b>Point donation</b>
          RK7.71
        </li>
      </ul>
      <p className="border-b border-dashed border-b-current px-4 pb-2.5">
        771 points @ RM 0.01/point
      </p>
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
        <p className="text-[0.75em]">
          Thanks for helping us support the Penang Children's Home with your airmiles donation. Scan
          the code or follow the link to learn more: and See The Money Arrive
        </p>
      </footer>
    </article>
  );
}
