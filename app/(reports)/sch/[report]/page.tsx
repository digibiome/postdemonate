import {
  readReportAddress,
  reportLink,
  reportMetadata,
  type ReportProps,
} from '@/components/reports/address';
import {
  Facts,
  reportDate,
  ReportPage,
  ReportSection,
  ReportTable,
} from '@/components/reports/tracking-report';
import { withCurrency } from '@/libraries/money';
import { readPaymentSchedule } from '@/services/reporting/settlement';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';
export const generateMetadata = reportMetadata('Trustee payment schedule');

export default async function Page(props: ReportProps) {
  const { report: tag, highlightTag } = await readReportAddress(props);
  const schedule = await readPaymentSchedule(tag);
  if (!schedule) notFound();

  return (
    <ReportPage code="PAY" title="Trustee payment schedule" tag={schedule.tag}>
      <Facts
        items={[
          { label: 'Trustee account', value: schedule.trusteeAccount.tag },
          { label: 'Issued', value: reportDate(schedule.createdAt), plain: true },
          { label: 'Donations', value: schedule.count },
          { label: 'Total', value: withCurrency(schedule.amount) },
        ]}
      />
      <ReportSection title="Settlement advices">
        <ReportTable
          columns={[
            { label: 'Advice' },
            { label: 'Charity' },
            { label: 'Status' },
            { label: 'Donations', end: true },
            { label: 'Amount', end: true },
          ]}
          rows={schedule.settlements.map((advice) => ({
            key: advice.tag,
            highlighted: advice.donations.some((donation) => donation.tag === highlightTag),
            cells: [
              <Link
                className="underline"
                href={reportLink('/adv', advice.tag, highlightTag)}
                key="advice"
              >
                {advice.tag}
              </Link>,
              advice.charity.name,
              advice.status,
              advice.count,
              withCurrency(advice.amount),
            ],
          }))}
        />
      </ReportSection>
    </ReportPage>
  );
}
