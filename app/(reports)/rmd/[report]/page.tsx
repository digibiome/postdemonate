import { readReportAddress, reportMetadata, type ReportProps } from '@/components/reports/address';
import { DonationRows, Facts, ReportPage, reportDate } from '@/components/reports/tracking-report';
import { withCurrency } from '@/libraries/money';
import { readRemittanceReminder } from '@/services/reporting/tracking';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';
export const generateMetadata = reportMetadata('Remittance reminder');

export default async function Page(props: ReportProps) {
  const { report: tag, highlightTag } = await readReportAddress(props);
  const reminder = await readRemittanceReminder(tag);
  if (!reminder) notFound();
  const donations = reminder.remittance.acknowledgements.flatMap((ack) => ack.donations);
  return (
    <ReportPage code="RMD" title="Remittance reminder" tag={reminder.tag}>
      <Facts
        items={[
          { label: 'Partner', value: reminder.remittance.merchant.name },
          { label: 'Sent', value: reportDate(reminder.createdAt) },
          { label: 'Expected remittance', value: reportDate(reminder.remittance.dueBy) },
          { label: 'Outstanding', value: withCurrency(reminder.balance) },
          {
            label: 'Remittance advice',
            value: (
              <Link className="underline" href={`/rem/${reminder.remittance.tag}`}>
                {reminder.remittance.tag}
              </Link>
            ),
          },
        ]}
      />
      <DonationRows donations={donations} highlightTag={highlightTag} />
    </ReportPage>
  );
}
