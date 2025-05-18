import DonaidSmall from '@/components/graphics/donaidSmall';
import Link from 'next/link';
import QRCode from '@/components/graphics/qrCode';
import Clock from '@/components/graphics/clock';
import { advice } from '@/services/settlement';
import TimeText from '@/components/reports/time-text';
import DateText from '@/components/reports/date-text';
import { RM } from '@/libraries/utilities';

export default async function SettlementReport({
  params,
}: {
  params: Promise<{ report: string }>;
}) {
  const reportId = Number(decodeURIComponent((await params).report));
  const stl = await advice(reportId);
  if (!stl) {
    return;
  }
  return (
    <>
      <header className="grid gap-4 px-4 pt-6 sm:px-9">
        <header className="flex flex-wrap gap-y-2">
          <h1 className="space-x-1">
            <Link
              className="ms-0.5 space-x-2 sm:ms-0 sm:space-x-1"
              href={`${process.env.NEXT_PUBLIC_HOME_URL}`}
            >
              <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
              <span className="font-bold tracking-[-0.5] text-blue-700">DonAid</span>
            </Link>
            <span>Settlement Report</span>
            <span className="text-xs">v0</span>
          </h1>
        </header>
        <section className="flex flex-wrap items-end justify-between gap-y-6 text-stone-500">
          <ul className="text-sm">
            <li className="ms-1.5 space-x-[0.688rem] sm:ms-0 sm:space-x-1">
              <QRCode className="inline-block h-3 w-3 align-middle" />
              <span className="font-mono text-[0.625rem] text-stone-500">{stl.id}</span>
              <span className="rounded-xl border-[0.5px] border-stone-300 px-0.5 text-xs leading-none">
                {stl.status}
              </span>
            </li>
            <li className="ms-1.5 space-x-[0.688rem] sm:ms-0 sm:space-x-1">
              <Clock className="inline-block h-3 w-3 align-middle" />
              <time>
                <DateText
                  className="text-stone-400"
                  text={new Date(stl.updatedAt.getTime() - 24 * 60 * 60 * 1000).toISOString()}
                />{' '}
                <TimeText
                  text={new Date(stl.updatedAt.getTime() - 24 * 60 * 60 * 1000).toISOString()}
                />
                {` - `}
                <DateText className="text-stone-400" text={stl.updatedAt.toISOString()} />{' '}
                <TimeText text={stl.updatedAt.toISOString()} />
              </time>
            </li>
          </ul>
          <p className="grow text-end">
            <span className="block text-xs">Total Payable</span>
            <span className="block text-xl text-stone-700">{RM(stl.amount)}</span>
          </p>
        </section>
      </header>
      <section>
        <table className="w-full">
          <thead>
            <tr className="border-b-[0.5px] border-b-stone-300">
              <th className="ps-4 sm:ps-9">ID</th>
              <th>Charity</th>
              <th className="pe-4 sm:pe-9">Amount</th>
            </tr>
          </thead>
          <tbody>
            {stl.settlementSchedules.map((schedule) => (
              <tr key={schedule.id} className="border-b-[0.5px] border-b-stone-300 bg-stone-100">
                <td className="py-2 ps-4 align-middle text-xs leading-none sm:ps-9">
                  {schedule.id}
                </td>
                <td className="py-2 align-middle font-mono text-[0.625rem] leading-none text-stone-500">
                  {schedule.charity.name}
                  {` · `}
                  {schedule.charity.id}
                </td>
                <td className="py-2 pe-4 align-middle sm:pe-9">{RM(schedule.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <footer className="flex flex-wrap items-baseline gap-y-2 px-4 py-6 sm:justify-between sm:px-9">
        <h1 className="space-x-1">
          <Link href={`${process.env.NEXT_PUBLIC_HOME_URL}`}>
            <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
            <span className="hidden font-bold tracking-[-0.5] text-blue-700 sm:inline">DonAid</span>
          </Link>
          <span className="hidden sm:inline">Settlement Report</span>
          <span className="hidden text-xs sm:inline">v0</span>
        </h1>
        <p className="space-x-1 text-sm text-stone-500">
          <TimeText text={stl.updatedAt.toISOString()} />
          <span>{` · `}</span>
          <DateText text={stl.updatedAt.toISOString()} />
        </p>
      </footer>
    </>
  );
}
