import { Facts, ReportPage, reportDate } from '@/components/reports/tracking-report';
import { withCurrency } from '@/libraries/money';
import { readReconciliationReport } from '@/services/reporting/tracking';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

type Props = {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag?: string | string[] }>;
};
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${decodeURIComponent((await params).report)} | Reconciliation report` };
}

export default async function Page({ params, searchParams }: Props) {
  const report = await readReconciliationReport(decodeURIComponent((await params).report));
  if (!report) notFound();
  const query = (await searchParams).tag;
  const donationTag = Array.isArray(query) ? query[0] : query;
  return (
    <ReportPage code="REC" title="Reconciliation report" tag={report.tag}>
      <Facts
        items={[
          { label: 'Trustee account', value: report.bankAccount.tag },
          { label: 'Reconciled', value: report.reconciledRecords },
          { label: 'Unreconciled', value: report.unreconciledRecords },
          { label: 'Created', value: reportDate(report.createdAt) },
          { label: 'Opening balance', value: withCurrency(report.openingBalance) },
          { label: 'Closing balance', value: withCurrency(report.closingBalance) },
        ]}
      />
      <Ledger
        title="Credits received"
        entries={report.creditReconciliations.map((entry) => ({
          id: `credit-${entry.credit.id}`,
          amount: entry.credit.amount,
          date: entry.credit.createdAt,
          detail: entry.remittance.merchant.name,
          report: entry.remittance.tag,
          href: `/rem/${entry.remittance.tag}`,
          highlighted: Boolean(
            donationTag &&
            entry.remittance.acknowledgements.some((ack) =>
              ack.donations.some((donation) => donation.tag === donationTag),
            ),
          ),
        }))}
      />
      <Ledger
        title="Debits released"
        entries={report.debitReconciliations.map((entry) => ({
          id: `debit-${entry.debit.id}`,
          amount: entry.debit.amount,
          date: entry.debit.createdAt,
          detail: entry.settlement.charity.name,
          report: entry.settlement.tag,
          href: `/adv/${entry.settlement.tag}`,
          highlighted: Boolean(
            donationTag &&
            entry.settlement.donations.some((donation) => donation.tag === donationTag),
          ),
        }))}
      />
    </ReportPage>
  );
}

function Ledger({
  title,
  entries,
}: {
  title: string;
  entries: {
    id: string;
    amount: number;
    date: Date;
    detail: string | null;
    report: string;
    href: string;
    highlighted: boolean;
  }[];
}) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {entries.length === 0 ? (
        <p className="text-ink-muted text-sm">No entries in this period.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-line border-b">
                <th className="py-3">Record</th>
                <th>Party</th>
                <th>Report</th>
                <th>Date</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr
                  key={entry.id}
                  className={`border-line-soft border-b ${entry.highlighted ? 'bg-brand-tint ring-brand-edge ring-1 ring-inset' : ''}`}
                >
                  <td className="py-3">{entry.id}</td>
                  <td>{entry.detail}</td>
                  <td>
                    <Link className="underline" href={entry.href}>
                      {entry.report}
                    </Link>
                  </td>
                  <td>{reportDate(entry.date)}</td>
                  <td className="text-right">{withCurrency(entry.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
