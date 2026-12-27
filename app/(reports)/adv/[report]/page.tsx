import {
  readReportAddress,
  reportLink,
  reportMetadata,
  type ReportProps,
} from '@/components/reports/address';
import {
  DonationRows,
  Facts,
  RemovedDonations,
  reportDate,
  ReportPage,
  ReportSection,
} from '@/components/reports/tracking-report';
import { withCurrency } from '@/libraries/money';
import { readSettlementAdvice } from '@/services/reporting/settlement';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';
export const generateMetadata = reportMetadata('Settlement advice');

export default async function Page(props: ReportProps) {
  const { report: tag, highlightTag } = await readReportAddress(props);
  const advice = await readSettlementAdvice(tag);
  if (!advice) notFound();
  const { paymentSchedule } = advice;

  return (
    <ReportPage code="ADV" title="Settlement advice" tag={advice.tag}>
      <Facts
        items={[
          { label: 'Charity', value: advice.charity.name },
          { label: 'Status', value: advice.status },
          { label: 'Donations', value: advice.count },
          { label: 'Total', value: withCurrency(advice.amount) },
          { label: 'Issued', value: reportDate(advice.createdAt), plain: true },
          { label: 'Due', value: reportDate(advice.dueBy), plain: true },
          { label: 'Balance', value: withCurrency(advice.balance), plain: true },
          {
            label: 'PAY schedule',
            value: paymentSchedule ? (
              <Link
                className="break-all underline"
                href={reportLink('/sch', paymentSchedule.tag, highlightTag)}
              >
                {paymentSchedule.tag}
              </Link>
            ) : (
              'Legacy advice'
            ),
            plain: true,
          },
        ]}
      />

      <ReportSection title="Source remittances">
        <ul className="divide-line-soft border-line-soft divide-y border-y">
          {advice.remittanceSettlements.map(({ remittance }) => (
            <li className="flex justify-between gap-4 py-3" key={remittance.tag}>
              <span>{remittance.merchant.name}</span>
              <span className="text-right text-sm break-all">{remittance.tag}</span>
            </li>
          ))}
        </ul>
      </ReportSection>

      <DonationRows
        donations={advice.donations}
        highlightTag={highlightTag}
        partnerLabel="Merchant"
        showStatus={false}
      >
        <RemovedDonations counted={advice.count} listed={advice.donations.length} />
      </DonationRows>

      {advice.debitReconciliations.length > 0 && (
        <ReportSection title="Reconciliation proof">
          <ul className="divide-line-soft border-line-soft divide-y border-y">
            {advice.debitReconciliations.map(({ reconciliation, debit }) => (
              <li className="flex justify-between py-3" key={reconciliation.tag}>
                <Link
                  className="underline"
                  href={reportLink('/rec', reconciliation.tag, highlightTag)}
                >
                  {reconciliation.tag}
                </Link>
                <span>
                  {withCurrency(debit.amount)} · {reportDate(debit.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </ReportSection>
      )}
    </ReportPage>
  );
}
