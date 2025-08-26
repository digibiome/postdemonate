'use client';
import QR from '@/components/shared/qr';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export default function Receipt() {
  const searchParams = useSearchParams();
  const tag = searchParams.get('tag');
  const number = searchParams.get('number');
  const amount = searchParams.get('amount');
  if (!tag || tag.length === 0 || !number || !amount) {
    return <div>Missing tag or number or amount</div>;
  }
  const url = process.env.NEXT_PUBLIC_DEMO_URL + '/donations/' + tag;
  return (
    <article className="grid grid-cols-1 gap-y-2 overflow-y-auto rounded bg-stone-200 py-3 font-mono text-stone-700 print:bg-none">
      <hgroup className="px-4 text-center">
        <h4 className="inline font-bold">McGyver</h4>
        <p className="inline"> Mutiara Damansara</p>
      </hgroup>
      <p className="border-t border-dashed border-t-current px-4 pt-4 text-center">
        Your order number: <br />
        <span className="text-4xl leading-[1.5]">{number}</span>
      </p>
      <h5 className="border-y border-dashed border-y-current px-4 py-2 text-center text-xs leading-none">
        Order list
      </h5>
      <ul className="px-4 py-2">
        <li>
          <dl>
            <dt className="font-bold">
              <span>McBurgher Set</span>
              <span className="float-right">16.90</span>
            </dt>
            <dd>McBurgher Deluxe</dd>
            <dd>McGee Fries</dd>
            <dd>Cola Xero</dd>
          </dl>
        </li>
        <li>
          <dl>
            <dt className="font-bold">
              <span>McWhurries</span>
              <span className="float-right">4.60</span>
            </dt>
            <dd>Mint · Medium</dd>
          </dl>
        </li>
      </ul>
      <footer className="px-4 text-end">
        <p>
          <span className="text-xs leading-none">SST (8%) </span>
          <span className="font-bold">1.72</span>
        </p>
        <p>
          <span className="text-xs leading-none">Donation </span>
          <span className="font-bold">{(Number(amount) / 100).toFixed(2)}</span>
        </p>
        <p>
          <span className="text-xs leading-none">Total </span>
          <span className="font-bold">23.30</span>
        </p>
      </footer>
      <aside className="space-y-2 border-t border-dashed border-t-current px-4 py-4 text-center print:px-0">
        <h5 className="inline-flex gap-1">
          <span className="font-bold">DonAid</span>Donation Tracker
        </h5>
        <QR className="h-auto w-full" url={url} />
        <Link className="text-xs break-all text-amber-700" href={url}>
          {tag}
        </Link>
        <p>C’mon. To follow your kind donation, just scan me. And see the money arrive.</p>
      </aside>
    </article>
  );
}
