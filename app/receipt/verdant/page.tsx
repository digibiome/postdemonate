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
    <article className="grid gap-y-2 overflow-y-auto rounded bg-stone-200 py-3 font-mono text-stone-700 *:px-4 print:bg-none">
      <hgroup className="text-center">
        <h4 className="inline font-bold">Besco</h4>
        <p className="inline"> Sri Alam</p>
      </hgroup>
      <h5 className="border-y border-dashed border-y-current py-2 text-xs leading-none">
        Purchase list
      </h5>
      <ul className="py-2 text-sm">
        <li>
          <dl>
            <dt className="font-bold">
              <span>Breadwinner Loaf</span>
              <span className="float-right">4.50</span>
            </dt>
            <dd>Regular · 500g</dd>
          </dl>
        </li>
        <li>
          <dl>
            <dt className="font-bold">
              <span>Bigg’s Butter</span>
              <span className="float-right">4.20</span>
            </dt>
            <dd>Salted · 250g</dd>
          </dl>
        </li>
        <li>
          <dl>
            <dt className="font-bold">
              <span>Verdant Drinking Water</span>
              <span className="float-right">4.20</span>
            </dt>
            <dd>500 mL · Hopewell Campaign</dd>
          </dl>
        </li>
      </ul>
      <footer className="text-end">
        <p>
          <span className="text-xs leading-none">SST (8%) </span>
          <span className="font-bold">1.03</span>
        </p>
        <p>
          <span className="text-xs leading-none">Donation </span>
          <span className="font-bold">{(Number(amount) / 100).toFixed(2)}</span>
        </p>
        <p>
          <span className="text-xs leading-none">Total </span>
          <span className="font-bold">13.90</span>
        </p>
      </footer>
      <aside className="space-y-2 border-t border-dashed border-t-current py-4 text-center">
        <h5 className="text-center">
          <span className="font-bold">DonAid</span> Donation Tracker
        </h5>
        <QR className="h-auto max-h-[calc(100vh-2rem)] w-full max-w-full" url={url} />
        <Link className="text-xs break-all text-amber-700" href={url}>
          {tag}
        </Link>
        <p>
          Scan the code to learn more about Verdant’s support for Watergate Foundation. And to See
          The Money Arrive
        </p>
      </aside>
    </article>
  );
}
