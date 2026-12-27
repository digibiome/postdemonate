import {
  DonationRows,
  Facts,
  RemovedDonations,
  ReportPage,
  reportDate,
} from '@/components/reports/tracking-report';
import { RemittanceStatus } from '@/database/resources/enums';
import { withCurrency } from '@/libraries/money';
import { readRemittanceReport } from '@/services/reporting/tracking';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

type Props = {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag?: string | string[] }>;
};
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${decodeURIComponent((await params).report)} | Remittance advice` };
}

export default async function Page({ params, searchParams }: Props) {
  const report = await readRemittanceReport(decodeURIComponent((await params).report));
  if (!report) notFound();
  const queryTag = (await searchParams).tag;
  const donations = report.acknowledgements.flatMap((ack) => ack.donations);
  return (
    <ReportPage code="REM" title="Remittance advice" tag={report.tag}>
      <Facts
        items={[
          { label: 'Partner', value: report.merchant.name },
          { label: 'Status', value: report.status },
          { label: 'Donations', value: report.count },
          { label: 'Total', value: withCurrency(report.amount) },
          { label: 'Issued', value: reportDate(report.issuedAt) },
          { label: 'Due', value: reportDate(report.dueBy) },
          { label: 'Received', value: reportDate(report.receivedAt) },
          { label: 'Balance', value: withCurrency(report.balance) },
        ]}
      />
      <DonationRows
        donations={donations}
        highlightTag={Array.isArray(queryTag) ? queryTag[0] : queryTag}
      />
      {/* A superseded remittance handed its donations over, so they were not removed. */}
      {report.status !== RemittanceStatus.SUPERSEDED && (
        <RemovedDonations counted={report.count} listed={donations.length} />
      )}
    </ReportPage>
  );
}
