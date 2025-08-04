import ContextProvider from '@/components/reports/context';
import DateText from '@/components/reports/date-text';
import RRCFooter from '@/components/reports/rrc/footer';
import PartnerGuide from '@/components/reports/rrc/guides/partner';
import PeriodGuide from '@/components/reports/rrc/guides/period';
import RemittanceGuide from '@/components/reports/rrc/guides/remittance';
import ReportGuide from '@/components/reports/rrc/guides/report';
import StatusGuide from '@/components/reports/rrc/guides/status';
import TotalGuide from '@/components/reports/rrc/guides/total';
import RRCHeader from '@/components/reports/rrc/header';
import TimeText from '@/components/reports/time-text';
import { ID, RM } from '@/libraries/utilities';
import { receipt } from '@/services/remittance';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

export default async function RemittanceReceipt({
  params,
}: {
  params: Promise<{ report: string }>;
}) {
  // get remittance receipt details
  const rem = await receipt(decodeURIComponent((await params).report));
  if (!rem) notFound();
  // for guides
  const title = 'Acknowledgement Report';
  const steps = [
    { key: 'partner', desc: <PartnerGuide /> },
    { key: 'remittance', desc: <RemittanceGuide /> },
    { key: 'period', desc: <PeriodGuide /> },
    { key: 'status', desc: <StatusGuide /> },
    { key: 'total', desc: <TotalGuide /> },
    { key: 'report', desc: <ReportGuide /> },
  ];
  const totalSteps = 5;
  return (
    <Suspense>
      <ContextProvider>
        <RRCHeader rem={rem} title={title} steps={steps} totalSteps={totalSteps} />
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
              {rem.remittanceRecords.map((record) => (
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
        <RRCFooter rem={rem} />
      </ContextProvider>
    </Suspense>
  );
}
