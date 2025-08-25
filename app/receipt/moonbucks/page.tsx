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
    <article className="grid grid-cols-1 gap-y-2 overflow-y-auto rounded bg-stone-200 py-3 font-mono text-stone-700 *:px-4 print:bg-none">
      <hgroup className="text-center">
        <h4 className="inline font-bold">Moonbucks</h4>
        <p className="inline"> Bukit Bintang</p>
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
              <span>Latte</span>
              <span className="float-right">12.90</span>
            </dt>
            <dd>Hot · Regular</dd>
          </dl>
        </li>
        <li>
          <dl>
            <dt className="font-bold">
              <span>Red Velvet</span>
              <span className="float-right">8.50</span>
            </dt>
            <dd>1 slice</dd>
          </dl>
        </li>
      </ul>
      <footer className="text-end">
        <p>
          <span className="text-xs leading-none">SST (8%) </span>
          <span className="font-bold">1.71</span>
        </p>
        <p>
          <span className="text-xs leading-none">Donation (200 points) </span>
          <span className="font-bold">{(Number(amount) / 100).toFixed(2)}</span>
        </p>
        <p>
          <span className="text-xs leading-none">Total </span>
          <span className="font-bold">23.11</span>
        </p>
      </footer>
      <aside className="space-y-2 border-t border-dashed border-t-current py-4 text-center">
        <h5 className="inline-flex gap-1">
          <span className="font-bold">DonAid</span> Donation Tracker
        </h5>
        <QR className="h-auto w-full max-w-full" url={url} />
        <p>Scan me</p>
      </aside>
    </article>
  );
}
