import { getDateTimeLocale } from '@/libraries/temporal';
import { withCurrency } from '@/libraries/money';
import Link from 'next/link';
import type { ReactNode } from 'react';

export type ReportDonation = {
  tag: string;
  amount: number;
  createdAt: Date;
  status: string;
  partnership: {
    merchant: { name: string | null };
    campaign: { name: string | null; charity: { name: string | null } };
  };
};

export function ReportPage({
  code,
  title,
  tag,
  children,
}: {
  code: string;
  title: string;
  tag: string;
  children: ReactNode;
}) {
  return (
    <main className="dark:bg-page flex flex-1 flex-col gap-8 bg-white p-6 sm:p-10">
      <header className="border-line border-b pb-6">
        <p className="text-brand text-sm font-semibold tracking-widest uppercase">{code}</p>
        <h1 className="mt-2 text-2xl font-semibold">{title}</h1>
        <p className="text-ink-muted mt-3 text-sm break-all">{tag}</p>
      </header>
      {children}
    </main>
  );
}

export function Facts({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-5 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-ink-muted text-sm">{item.label}</dt>
          <dd className="mt-1 font-semibold">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DonationRows({
  donations,
  highlightTag,
}: {
  donations: ReportDonation[];
  highlightTag?: string;
}) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">Donations</h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-line border-b">
              <th className="py-3 pr-4">Donation</th>
              <th className="py-3 pr-4">Partner</th>
              <th className="py-3 pr-4">Campaign</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {donations.map((donation) => (
              <tr
                id={`donation-${donation.tag}`}
                className={`border-line-soft border-b ${donation.tag === highlightTag ? 'bg-brand-tint ring-brand-edge ring-1 ring-inset' : ''}`}
                key={donation.tag}
              >
                <td className="py-3 pr-4">
                  <Link className="underline" href={`/donations/${donation.tag}?details=true`}>
                    {donation.tag}
                  </Link>
                </td>
                <td className="py-3 pr-4">{donation.partnership.merchant.name}</td>
                <td className="py-3 pr-4">{donation.partnership.campaign.name}</td>
                <td className="py-3 pr-4">{donation.status}</td>
                <td className="py-3 text-right">{withCurrency(donation.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Explains a report that lists fewer donations than it counted. */
export function RemovedDonations({ counted, listed }: { counted: number; listed: number }) {
  if (listed >= counted) return null;
  return (
    <p className="text-sm text-stone-500">
      {listed === 0
        ? 'The donations are no longer listed.'
        : `${counted - listed} of ${counted} donations are no longer listed.`}{' '}
      Donations are removed a year after their campaign period ends. The totals above still include
      them.
    </p>
  );
}

export function reportDate(value: Date | null | undefined) {
  return value ? getDateTimeLocale(value) : 'Pending';
}
