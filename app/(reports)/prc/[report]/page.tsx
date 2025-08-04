import ContextProvider from '@/components/reports/context';
import DateText from '@/components/reports/date-text';
import PRCFooter from '@/components/reports/prc/footer';
import CharityGuide from '@/components/reports/prc/guides/charity';
import PeriodGuide from '@/components/reports/prc/guides/period';
import PaymentGuide from '@/components/reports/prc/guides/payment';
import ReportGuide from '@/components/reports/prc/guides/report';
import StatusGuide from '@/components/reports/prc/guides/status';
import TotalGuide from '@/components/reports/prc/guides/total';
import PRCHeader from '@/components/reports/prc/header';
import TimeText from '@/components/reports/time-text';
import { ID, RM } from '@/libraries/utilities';
import { receipt } from '@/services/settlement';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

export default async function RemittanceReceipt({
  params,
}: {
  params: Promise<{ report: string }>;
}) {
  // get remittance receipt details
  const pay = await receipt(decodeURIComponent((await params).report));
  if (!pay) notFound();
  // for guides
  const title = 'Payment Receipt';
  const steps = [
    { key: 'charity', desc: <CharityGuide /> },
    { key: 'payment', desc: <PaymentGuide /> },
    { key: 'period', desc: <PeriodGuide /> },
    { key: 'status', desc: <StatusGuide /> },
    { key: 'total', desc: <TotalGuide /> },
    { key: 'report', desc: <ReportGuide /> },
  ];
  const totalSteps = 5;
  return (
    <Suspense>
      <ContextProvider>
        <PRCHeader pay={pay} title={title} steps={steps} totalSteps={totalSteps} />
        <main>
          <table className="w-full">
            <thead>
              <tr className="border-y-[0.5px] border-y-stone-300 bg-stone-100/50">
                <th className="py-2 ps-4 md:ps-9">Time</th>
                <th className="py-2">Bank transaction</th>
                <th className="py-2 pe-4 text-end md:pe-9">Amount</th>
              </tr>
            </thead>
            <tbody>
              {pay.settlementRecords.map((record) => (
                <tr key={record.id} className="[&_td]:bg-stone-100 [&:hover_td]:bg-stone-200">
                  <td className="py-2 ps-4 align-middle md:ps-9">
                    <time className="flex flex-wrap items-baseline gap-x-2 text-sm">
                      <TimeText date={record.timestamp} />
                      <DateText
                        className="text-xs leading-none text-stone-400"
                        date={record.timestamp}
                      />
                    </time>
                  </td>
                  <td className="py-2 align-middle leading-none text-stone-500">{ID(record.id)}</td>
                  <td className="py-2 pe-4 text-end align-middle md:pe-9">
                    {RM(record.bankRecord.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </main>
        <PRCFooter pay={pay} />
      </ContextProvider>
    </Suspense>
  );
}
