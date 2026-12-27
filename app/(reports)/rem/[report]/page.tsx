import { readReportAddress, reportMetadata, type ReportProps } from '@/components/reports/address';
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
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';
export const generateMetadata = reportMetadata('Remittance advice');

export default async function Page(props: ReportProps) {
  const { report: tag, highlightTag } = await readReportAddress(props);
  const report = await readRemittanceReport(tag);
  if (!report) notFound();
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
      <DonationRows donations={donations} highlightTag={highlightTag} />
      {/* A superseded remittance handed its donations over, so they were not removed. */}
      {report.status !== RemittanceStatus.SUPERSEDED && (
        <RemovedDonations counted={report.count} listed={donations.length} />
      )}
    </ReportPage>
  );
}
