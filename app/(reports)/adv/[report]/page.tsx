import { RemovedDonations } from '@/components/reports/tracking-report';
import { readSettlementAdvice } from '@/services/reporting/settlement';
import { withCurrency } from '@/libraries/money';
import { getDateTimeLocale } from '@/libraries/temporal';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

type Props = {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag?: string | string[] }>;
};

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const report = decodeURIComponent((await params).report);
  return { title: `${report} | Settlement advice` };
}

export default async function SettlementAdviceReport({ params, searchParams }: Props) {
  const report = decodeURIComponent((await params).report);
  const queryTag = (await searchParams).tag;
  const highlightTag = Array.isArray(queryTag) ? queryTag[0] : queryTag;
  const advice = await readSettlementAdvice(report);
  if (advice === null) notFound();

  return (
    <main className="dark:bg-page flex flex-1 flex-col gap-8 bg-white p-6 sm:p-10">
      <header className="border-line border-b pb-6">
        <p className="text-brand text-sm font-semibold tracking-widest uppercase">ADV</p>
        <h1 className="mt-2 text-2xl font-semibold">Settlement advice</h1>
        <p className="text-ink-muted mt-3 text-sm break-all">{advice.tag}</p>
      </header>

      <dl className="grid grid-cols-2 gap-5 sm:grid-cols-4">
        <div>
          <dt className="text-ink-muted text-sm">Charity</dt>
          <dd className="mt-1 font-semibold">{advice.charity.name}</dd>
        </div>
        <div>
          <dt className="text-ink-muted text-sm">Status</dt>
          <dd className="mt-1 font-semibold">{advice.status}</dd>
        </div>
        <div>
          <dt className="text-ink-muted text-sm">Donations</dt>
          <dd className="mt-1 font-semibold">{advice.count}</dd>
        </div>
        <div>
          <dt className="text-ink-muted text-sm">Total</dt>
          <dd className="mt-1 font-semibold">{withCurrency(advice.amount)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted text-sm">Issued</dt>
          <dd className="mt-1">{getDateTimeLocale(advice.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted text-sm">Due</dt>
          <dd className="mt-1">{getDateTimeLocale(advice.dueBy)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted text-sm">Balance</dt>
          <dd className="mt-1">{withCurrency(advice.balance)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted text-sm">PAY schedule</dt>
          <dd className="mt-1 break-all">
            {advice.paymentSchedule === null ? (
              'Legacy advice'
            ) : (
              <Link
                className="underline"
                href={`/sch/${advice.paymentSchedule.tag}${highlightTag ? `?tag=${encodeURIComponent(highlightTag)}` : ''}`}
              >
                {advice.paymentSchedule.tag}
              </Link>
            )}
          </dd>
        </div>
      </dl>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Source remittances</h2>
        <ul className="divide-line-soft border-line-soft divide-y border-y">
          {advice.remittanceSettlements.map(({ remittance }) => (
            <li className="flex justify-between gap-4 py-3" key={remittance.tag}>
              <span>{remittance.merchant.name}</span>
              <span className="text-right text-sm break-all">{remittance.tag}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Donations</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-line border-b">
                <th className="py-3 pr-4">Donation</th>
                <th className="py-3 pr-4">Merchant</th>
                <th className="py-3 pr-4">Campaign</th>
                <th className="py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {advice.donations.map((donation) => (
                <tr
                  className={`border-line-soft border-b ${donation.tag === highlightTag ? 'bg-brand-tint ring-brand-edge ring-1 ring-inset' : ''}`}
                  key={donation.tag}
                >
                  <td className="py-3 pr-4">
                    <Link className="underline" href={`/donations/${donation.tag}`}>
                      {donation.tag}
                    </Link>
                  </td>
                  <td className="py-3 pr-4">{donation.partnership.merchant.name}</td>
                  <td className="py-3 pr-4">{donation.partnership.campaign.name}</td>
                  <td className="py-3 text-right">{withCurrency(donation.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <RemovedDonations counted={advice.count} listed={advice.donations.length} />
      </section>

      {advice.debitReconciliations.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Reconciliation proof</h2>
          <ul className="divide-line-soft border-line-soft divide-y border-y">
            {advice.debitReconciliations.map(({ reconciliation, debit }) => (
              <li className="flex justify-between py-3" key={reconciliation.tag}>
                <Link
                  className="underline"
                  href={`/rec/${reconciliation.tag}${highlightTag ? `?tag=${encodeURIComponent(highlightTag)}` : ''}`}
                >
                  {reconciliation.tag}
                </Link>
                <span>
                  {withCurrency(debit.amount)} · {getDateTimeLocale(debit.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
