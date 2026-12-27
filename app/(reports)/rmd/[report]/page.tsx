import { DonationRows, Facts, ReportPage, reportDate } from '@/components/reports/tracking-report';
import { withCurrency } from '@/libraries/money';
import { readRemittanceReminder } from '@/services/reporting/tracking';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

type Props = {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag?: string | string[] }>;
};
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${decodeURIComponent((await params).report)} | Remittance reminder` };
}

export default async function Page({ params, searchParams }: Props) {
  const reminder = await readRemittanceReminder(decodeURIComponent((await params).report));
  if (!reminder) notFound();
  const queryTag = (await searchParams).tag;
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
      <DonationRows
        donations={donations}
        highlightTag={Array.isArray(queryTag) ? queryTag[0] : queryTag}
      />
    </ReportPage>
  );
}
