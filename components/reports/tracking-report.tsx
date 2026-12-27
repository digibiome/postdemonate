import { getDateTimeLocale } from '@/libraries/temporal';
import { publicDonationTag } from '@/domain/donation-tag';
import { withCurrency } from '@/libraries/money';
import { cn } from '@sglara/cn';
import Link from 'next/link';
import type { ReactNode } from 'react';

type ReportDonation = {
  tag: string;
  amount: number;
  status: string;
  partnership: {
    merchant: { name: string | null };
    campaign: { name: string | null };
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

type Fact = {
  label: string;
  value: ReactNode;
  /** Shown in normal weight. */
  plain?: boolean;
};

export function Facts({ items }: { items: Fact[] }) {
  return (
    <dl className="grid grid-cols-2 gap-5 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-ink-muted text-sm">{item.label}</dt>
          <dd className={cn('mt-1', !item.plain && 'font-semibold')}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A titled part of a report. */
export function ReportSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

type Column = { label: string; end?: boolean };

/** Rows of a report. The columns and each row's cells go in the same order. */
export function ReportTable({
  columns,
  rows,
}: {
  columns: Column[];
  rows: { key: string; id?: string; highlighted: boolean; cells: ReactNode[] }[];
}) {
  const cellStyle = (index: number) =>
    cn('py-3', index < columns.length - 1 && 'pr-4', columns[index].end && 'text-right');
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-line border-b">
            {columns.map(({ label }, index) => (
              <th className={cellStyle(index)} key={label}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, id, highlighted, cells }) => (
            <tr
              className={cn(
                'border-line-soft border-b',
                highlighted && 'bg-brand-tint ring-brand-edge ring-1 ring-inset',
              )}
              id={id}
              key={key}
            >
              {cells.map((cell, index) => (
                <td className={cellStyle(index)} key={columns[index].label}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The row's place on the page, which says no more than the row itself. */
export function donationRowId(tag: string) {
  return `donation-${publicDonationTag(tag)}`;
}

/**
 * Anyone can open a report, so it shows each donation without its private code, and links only the
 * donor's own. The whole tag must not reach the browser in any other way either, such as in a key.
 * Donations from before the code existed keep their link.
 */
export function DonationRows({
  donations,
  highlightTag,
  partnerLabel = 'Partner',
  showStatus = true,
  children,
}: {
  donations: ReportDonation[];
  highlightTag?: string;
  partnerLabel?: string;
  showStatus?: boolean;
  /** Shown right below the rows. */
  children?: ReactNode;
}) {
  return (
    <ReportSection title="Donations">
      <ReportTable
        columns={[
          { label: 'Donation' },
          { label: partnerLabel },
          { label: 'Campaign' },
          ...(showStatus ? [{ label: 'Status' }] : []),
          { label: 'Amount', end: true },
        ]}
        rows={donations.map(({ tag, amount, status, partnership }, index) => ({
          key: String(index),
          id: donationRowId(tag),
          highlighted: tag === highlightTag,
          cells: [
            tag === highlightTag || tag === publicDonationTag(tag) ? (
              <Link className="underline" href={`/donations/${tag}`} key="donation">
                {publicDonationTag(tag)}
              </Link>
            ) : (
              publicDonationTag(tag)
            ),
            partnership.merchant.name,
            partnership.campaign.name,
            ...(showStatus ? [status] : []),
            withCurrency(amount),
          ],
        }))}
      />
      {children}
    </ReportSection>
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
