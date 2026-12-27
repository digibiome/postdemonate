import QR from '@/components/demo/donation/qr';
import { cn } from '@sglara/cn';
import Link from 'next/link';
import { publicDemoUrl } from '@/libraries/url';
export default function MelodiesReceipt({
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
          <b>Table</b> 90
        </p>
      </header>
      <section
        aria-describedby="receipt-title"
        className="border-b border-dashed border-b-current px-4 py-2"
      >
        <h2 id="receipt-title" className="font-bold">
          Melodies for Meals
        </h2>
        <p>Charity Gala</p>
        <p>21 March 2025 · Saturday</p>
        <p>StarHill Banquet KL</p>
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
          This QR is your table for the event. You can also scan it for more info about the appeal.
          And track your donation’s delivery
        </p>
      </footer>
    </article>
  );
}
