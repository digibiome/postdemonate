'use client';
import QR from '@/components/shared/qr';
import { WorkSansType } from '@/libraries/google-fonts';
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
    <article
      className={
        'grid gap-y-2 overflow-y-auto rounded bg-stone-200 py-3 text-stone-700 *:px-4 print:bg-none' +
        WorkSansType.className
      }
    >
      <hgroup className="block text-xl">
        <h4 className="inline">Table</h4>
        <p className="float-right inline"> {number}</p>
      </hgroup>
      <div className="border-y border-dashed border-y-current py-2">
        <h5 className="mb-1 block text-3xl font-bold">Charity Gala</h5>
        <p>21 March 2025 · Saturday</p>
        <p>StarHill Banquet, KL</p>
      </div>
      <aside className="grid gap-y-2">
        <h5 className="text-center">
          <span className="font-bold">DonAid</span> Donation Tracker
        </h5>
        <QR className="h-auto max-h-[calc(100vh-2rem)] w-full max-w-full" url={url} />
        <Link className="text-xs break-all text-amber-700" href={url}>
          {tag}
        </Link>
        <p>
          This QR code is your table ticket for the event. You can also scan it for more about the
          appeal. And to track your donation’s delivery
        </p>
      </aside>
    </article>
  );
}
