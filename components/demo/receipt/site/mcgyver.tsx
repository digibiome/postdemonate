import QR from '@/components/demo/donation/qr';
import { cn } from '@sglara/cn';
import Link from 'next/link';
import { MCGYVER_ORDER } from '@/domain/demo';
import { displayAmount } from '@/libraries/money';
import { publicDemoUrl } from '@/libraries/url';

export default function McGyverReceipt({
  className,
  tag,
  amount,
  invert = false,
}: {
  className?: string;
  tag: string;
  amount: number;
  invert?: boolean;
}) {
  const url = publicDemoUrl(`/donations/${tag}`);
  return (
    <article className={cn('font-mono', className)}>
      <header>
        <p className="flex justify-between border-b border-dashed border-b-current px-4 py-2">
          <b>McGyver</b> Mutiara Damansara
        </p>
        <p className="flex justify-between border-b border-dashed border-b-current px-4 py-2">
          Order <span>No: 54</span>
        </p>
      </header>
      <ul className="grid gap-y-2 px-4 py-2">
        <li className="flex justify-between">
          <b>McBurger Set</b>
          {displayAmount(MCGYVER_ORDER.burgerSet).toFixed(2)}
        </li>
        <li className="flex justify-between">
          <b>McWhurries</b>
          {displayAmount(MCGYVER_ORDER.mcwhurries).toFixed(2)}
        </li>
      </ul>
      <div className="border-b border-dashed border-b-current px-4 py-2 text-end">
        <p>
          <span className="opacity-80">SST (8%)</span> {displayAmount(MCGYVER_ORDER.sst).toFixed(2)}
        </p>
        <p>
          <span className="opacity-80">Donation</span> {displayAmount(amount).toFixed(2)}
        </p>
        <p>
          <span className="opacity-80">Total</span>{' '}
          {displayAmount(MCGYVER_ORDER.total + amount).toFixed(2)}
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
          C’mon. To follow your kind donation, just scan me. And see the money arrive.
        </p>
      </footer>
    </article>
  );
}
