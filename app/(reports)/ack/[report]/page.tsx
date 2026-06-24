import { DonationRows, Facts, ReportPage, reportDate } from '@/components/reports/tracking-report';
import { withCurrency } from '@/libraries/money';
import { readAcknowledgementReport } from '@/services/reporting/tracking';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

type Props = {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag?: string | string[] }>;
};
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${(await params).report} | Acknowledgement report` };
}

export default async function Page({ params, searchParams }: Props) {
  const report = await readAcknowledgementReport((await params).report);
  if (!report) notFound();
  const queryTag = (await searchParams).tag;
  return (
    <ReportPage code="ACK" title="Acknowledgement report" tag={report.tag}>
      <Facts
        items={[
          { label: 'Partner', value: report.partnership.merchant.name },
          { label: 'Status', value: report.status },
          { label: 'Donations', value: report.count },
          { label: 'Total', value: withCurrency(report.amount) },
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
      <DonationRows
        donations={report.donations}
        highlightTag={Array.isArray(queryTag) ? queryTag[0] : queryTag}
      />
    </ReportPage>
  );
}
