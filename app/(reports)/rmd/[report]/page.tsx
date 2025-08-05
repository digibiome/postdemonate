import ContextProvider from '@/components/reports/context';
import DateText from '@/components/reports/date-text';
import RMDFooter from '@/components/reports/rmd/footer';
import PartnerGuide from '@/components/reports/rmd/guides/partner';
import ReminderGuide from '@/components/reports/rmd/guides/reminder';
import ReportGuide from '@/components/reports/rmd/guides/report';
import TimestampGuide from '@/components/reports/rmd/guides/timestamp';
import TotalGuide from '@/components/reports/rmd/guides/total';
import RMDHeader from '@/components/reports/rmd/header';
import TimeText from '@/components/reports/time-text';
import { RM } from '@/libraries/utilities';
import { reminder } from '@/services/remittance';
import Link from 'next/dist/client/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

export default async function RemittanceReceipt({
  params,
}: {
  params: Promise<{ report: string }>;
}) {
  // get remittance receipt details
  const rmd = await reminder(decodeURIComponent((await params).report));
  if (!rmd) notFound();
  // for guides
  const title = 'Remittance Reminder';
  const steps = [
    { key: 'partner', desc: <PartnerGuide /> },
    { key: 'reminder', desc: <ReminderGuide /> },
    { key: 'timestamp', desc: <TimestampGuide /> },
    { key: 'total', desc: <TotalGuide /> },
    { key: 'report', desc: <ReportGuide /> },
  ];
  const totalSteps = 4;
  return (
    <Suspense>
      <ContextProvider>
        <RMDHeader rmd={rmd} title={title} steps={steps} totalSteps={totalSteps} />
        <main className="mb-auto grow">
          <table className="w-full">
            <thead>
              <tr className="border-y-[0.5px] border-y-stone-300 bg-stone-100/50">
                <th className="py-2 ps-4 md:ps-9">Time</th>
                <th className="py-2">Remittance advice</th>
                <th className="py-2 text-end">Amount</th>
                <th className="py-2 pe-4 text-end md:pe-9">Reason</th>
              </tr>
            </thead>
            <tbody>
              <tr className="relative [&_td]:bg-stone-100 [&:hover_td]:bg-stone-200">
                <td className="py-2 ps-4 align-middle md:ps-9">
                  <time className="flex flex-wrap items-baseline gap-x-2 text-sm">
                    <TimeText date={rmd.remittance.createdAt} />
                    <DateText
                      className="text-xs leading-none text-stone-400"
                      date={rmd.remittance.createdAt}
                    />
                  </time>
                </td>
                <td className="py-2 align-middle leading-none text-stone-500">
                  <Link href={`/rem/${rmd.remittance.tag}`}>
                    <span className="absolute inset-0 z-10"></span>
                    {rmd.remittance.tag}
                  </Link>
                </td>
                <td className="py-2 text-end align-middle leading-none text-stone-500">
                  {RM(rmd.remittance.amount)}
                </td>
                <td className="py-2 pe-4 text-end align-middle md:pe-9">Delayed</td>
              </tr>
            </tbody>
          </table>
        </main>
        <RMDFooter rmd={rmd} />
      </ContextProvider>
    </Suspense>
  );
}
