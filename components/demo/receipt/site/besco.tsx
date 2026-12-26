import QR from '@/components/demo/donation/qr';
import { cn } from '@sglara/cn';
import Link from 'next/link';
import { publicDemoUrl } from '@/libraries/url';
export default function BescoReceipt({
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
          <b>Besco</b> Sri Alam
        </p>
        <p className="flex justify-between border-b border-dashed border-b-current px-4 py-2">
          Receipt <span>No: 67</span>
        </p>
      </header>
      <ul className="grid gap-y-2 px-4 py-2">
        <li className="flex justify-between">
          <b>Breadwinner Loaf</b>
          4.49
        </li>
        <li className="flex justify-between">
          <b>Bigg's Butter</b>
          4.19
        </li>
        <li className="flex justify-between">
          <b>Verdant Drinking Water</b>
          4.19
        </li>
      </ul>
      <div className="border-b border-dashed border-b-current px-4 py-2 text-end">
        <p>
          <span className="opacity-80">SST (8%)</span> 1.03
        </p>
        <p>
          <span className="opacity-80">Total</span> 13.90
        </p>
        <p>
          <span className="opacity-80">Donation from Verdant</span> 1.00
        </p>
      </div>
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
          Scan the code to learn more about Verdant’s support for Watergate Foundation. And to See
          The Money Arrive
        </p>
      </footer>
    </article>
  );
}
