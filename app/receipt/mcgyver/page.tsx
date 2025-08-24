'use client';
import QR from '@/components/shared/qr';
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
    <article className="grid gap-y-2 overflow-y-auto rounded bg-stone-200 py-3 font-mono text-stone-700 *:px-4 print:bg-none">
      <hgroup className="text-center">
        <h4 className="inline font-bold">McGyver</h4>
        <p className="inline"> Mutiara Damansara</p>
      </hgroup>
      <p className="border-t border-dashed border-t-current pt-4 text-center">
        Your order number: <br />
        <span className="text-4xl leading-[1.5]">{number}</span>
      </p>
      <h5 className="border-y border-dashed border-y-current py-2 text-center text-xs leading-none">
        Order list
      </h5>
      <ul className="py-2">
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
      <footer className="text-end">
        <p>
          <span className="text-xs leading-none">SST (8%) </span>
          <span className="font-bold">1.72</span>
        </p>
        <p>
          <span className="text-xs leading-none">Donation </span>
          <span className="font-bold">{amount}</span>
        </p>
        <p>
          <span className="text-xs leading-none">Total </span>
          <span className="font-bold">23.30</span>
        </p>
      </footer>
      <aside className="grid gap-y-2 border-t border-dashed border-t-current py-4 text-center">
        <h5>
          <span className="font-bold">DonAid</span> Donation Tracker
        </h5>
        <QR className="h-auto w-full max-w-full" url={url} />
        <p>Scan me</p>
      </aside>
    </article>
  );
}
