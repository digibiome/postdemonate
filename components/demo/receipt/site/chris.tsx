import QR from '@/components/demo/donation/qr';
import { cn } from '@sglara/cn';
import Link from 'next/link';
import { publicDemoUrl } from '@/libraries/url';
export default function ChrisReceipt({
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
          <b>Half Marathon</b> Runner 27
        </p>
      </header>
      <section
        aria-describedby="receipt-title"
        className="border-b border-dashed border-b-current px-4 py-2"
      >
        <h2 id="receipt-title" className="font-bold">
          Fun Run
        </h2>
        <p>11 Sep 2025 · Saturday</p>
        <p>MAEPS Serdang</p>
      </section>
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
          You can also scan it to follow your donation, and see how it can help Education Outreach
          volunteers tutoring school children for free.
        </p>
      </footer>
    </article>
  );
}
