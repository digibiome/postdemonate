import { readPaymentSchedule } from '@/services/reporting/settlement';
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
  return { title: `${report} | Trustee payment schedule` };
}

export default async function PaymentScheduleReport({ params, searchParams }: Props) {
  const report = decodeURIComponent((await params).report);
  const queryTag = (await searchParams).tag;
  const highlightTag = Array.isArray(queryTag) ? queryTag[0] : queryTag;
  const schedule = await readPaymentSchedule(report);
  if (schedule === null) notFound();

  return (
    <main className="dark:bg-page flex flex-1 flex-col gap-8 bg-white p-6 sm:p-10">
      <header className="border-line border-b pb-6">
        <p className="text-brand text-sm font-semibold tracking-widest uppercase">PAY</p>
        <h1 className="mt-2 text-2xl font-semibold">Trustee payment schedule</h1>
        <p className="text-ink-muted mt-3 text-sm break-all">{schedule.tag}</p>
      </header>

      <dl className="grid grid-cols-2 gap-5 sm:grid-cols-4">
        <div>
          <dt className="text-ink-muted text-sm">Trustee account</dt>
          <dd className="mt-1 font-semibold">{schedule.trusteeAccount.tag}</dd>
        </div>
        <div>
          <dt className="text-ink-muted text-sm">Issued</dt>
          <dd className="mt-1">{getDateTimeLocale(schedule.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted text-sm">Donations</dt>
          <dd className="mt-1 font-semibold">{schedule.count}</dd>
        </div>
        <div>
          <dt className="text-ink-muted text-sm">Total</dt>
          <dd className="mt-1 font-semibold">{withCurrency(schedule.amount)}</dd>
        </div>
      </dl>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Settlement advices</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-line border-b">
                <th className="py-3 pr-4">Advice</th>
                <th className="py-3 pr-4">Charity</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4 text-right">Donations</th>
                <th className="py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {schedule.settlements.map((advice) => (
                <tr
                  className={`border-line-soft border-b ${highlightTag && advice.donations.some((donation) => donation.tag === highlightTag) ? 'bg-brand-tint ring-brand-edge ring-1 ring-inset' : ''}`}
                  key={advice.tag}
                >
                  <td className="py-3 pr-4">
                    <Link
                      className="underline"
                      href={`/adv/${advice.tag}${highlightTag ? `?tag=${encodeURIComponent(highlightTag)}` : ''}`}
                    >
                      {advice.tag}
                    </Link>
                  </td>
                  <td className="py-3 pr-4">{advice.charity.name}</td>
                  <td className="py-3 pr-4">{advice.status}</td>
                  <td className="py-3 pr-4 text-right">{advice.count}</td>
                  <td className="py-3 text-right">{withCurrency(advice.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
