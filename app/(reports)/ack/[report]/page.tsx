import { readReportAddress, reportMetadata, type ReportProps } from '@/components/reports/address';
import ScrollToRow from '@/components/reports/scroll-to-row';
import {
  donationRowId,
  DonationRows,
  Facts,
  ReportPage,
  reportDate,
} from '@/components/reports/tracking-report';
import { withCurrency } from '@/libraries/money';
import { fillAcknowledgement } from '@/services/collection/generation';
import { readAcknowledgementReport } from '@/services/reporting/tracking';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';
export const generateMetadata = reportMetadata('Acknowledgement report');

export default async function Page(props: ReportProps) {
  const { report: tag, highlightTag } = await readReportAddress(props);
  // Covers a donor who opens the report before the fill started by their donation has finished.
  await fillAcknowledgement({ tag, trigger: 'report-view' });
  const report = await readAcknowledgementReport(tag);
  if (!report) notFound();
  // The stored totals stay at zero until the acknowledgement closes.
  const total = report.donations.reduce((sum, { amount }) => sum + amount, 0);
  return (
    <ReportPage code="ACK" title="Acknowledgement report" tag={report.tag}>
      <Facts
        items={[
          { label: 'Partner', value: report.partnership.merchant.name },
          { label: 'Status', value: report.status },
          { label: 'Donations', value: report.donations.length },
          { label: 'Total', value: withCurrency(total) },
          { label: 'Opened', value: reportDate(report.createdAt) },
          { label: 'Closed', value: reportDate(report.closedAt) },
          {
            label: 'Remittance',
            value: report.remittance ? (
              <Link className="underline" href={`/rem/${report.remittance.tag}`}>
                {report.remittance.tag}
              </Link>
            ) : (
              'Pending'
            ),
          },
        ]}
      />
      <DonationRows donations={report.donations} highlightTag={highlightTag} />
      {highlightTag && <ScrollToRow id={donationRowId(highlightTag)} />}
    </ReportPage>
  );
}
