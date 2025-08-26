'use client';
import Forward from '@/components/graphics/forward';
import QR from '@/components/shared/qr';
import { useSearchParams } from 'next/navigation';
import Total from '../../../components/reports/ack/guides/total';
import Link from 'next/link';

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
    <article className="grid grid-cols-1 overflow-y-auto rounded bg-stone-200 text-stone-700 print:bg-none">
      <h4 className="bg-black px-4 py-3 text-center text-2xl font-extrabold text-white italic">
        AirMalaysia
      </h4>
      <h5 className="text-semibold px-4 py-2 text-center font-extrabold uppercase">Receipt</h5>
      <dl className="grid gap-y-1.5 px-4 pt-2 pb-4">
        <div>
          <dt className="font-bold">Fare</dt>
          <dd>RM 771</dd>
        </div>
        <div>
          <dt className="font-bold">Point donation</dt>
          <dd>RM 7.71</dd>
          <dd className="text-sm italic">771 pts @ RM 0.01 / pts</dd>
        </div>
      </dl>
      <aside className="space-y-2 border-t border-dashed border-t-current px-4 py-4 text-center print:px-0">
        <h5 className="inline-flex gap-1">
          <span className="font-bold">DonAid</span> Donation Tracker
        </h5>
        <QR className="h-auto w-full max-w-full" url={url} />
        <Link className="text-xs break-all text-amber-700" href={url}>
          {tag}
        </Link>
        <p>
          Thanks for helping us support the Penang Children's Home with your airmiles donation. Scan
          the code or follow the link to learn more: and See The Money Arrive
        </p>
      </aside>
    </article>
  );
}
