import DonaidSmall from '@/components/graphics/donaidSmall';
import Link from 'next/link';
import Image from 'next/image';
import QRCode from '@/components/graphics/qrCode';
import Clock from '@/components/graphics/clock';
// import Money from '@/components/graphics/money';
import { report } from '@/services/settlement';
import TimeText from '@/components/reports/time-text';
import DateText from '@/components/reports/date-text';
import { RM } from '@/libraries/utilities';
import clsx from 'clsx';

export default async function SettlementSchedule({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag: string }>;
}) {
  const tag = decodeURIComponent((await searchParams).tag);
  console.log('tag', tag);
  const sch = await report(decodeURIComponent((await params).report));
  if (!sch) {
    return;
  }
  // const firstDonation = sch.donations[0];
  // const lastDonation = sch.donations[sch.count - 1];
  return (
    <>
      <header className="grid gap-4 px-4 pt-6 sm:px-9">
        <header className="flex flex-wrap justify-between gap-y-2">
          <h1 className="space-x-1">
            <Link className="ms-0.5 space-x-2 sm:ms-0 sm:space-x-1" href="/">
              <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
              <span className="font-bold tracking-[-0.5] text-blue-700">DonAid</span>
            </Link>
            <span>Settlement Advice</span>
            <span className="text-xs">v0</span>
          </h1>
          <p className="inline-flex flex-row-reverse items-center gap-x-1 sm:flex-row">
            <span className="inline-flex flex-row-reverse items-baseline gap-x-1 sm:flex-row">
              <span className="text-xs text-stone-400">{sch.charity.id}</span>
              <span>{sch.charity.name}</span>
            </span>
            <Image
              className="rounded-xl border border-stone-300 bg-white p-1"
              src={`/assets/charities/${sch.charity.slug}/logo.png`}
              alt="Charity"
              width={24}
              height={24}
            />
          </p>
        </header>
        <section className="flex flex-wrap items-end justify-between gap-y-6 text-stone-500">
          <ul className="text-sm">
            <li className="ms-1.5 space-x-[0.688rem] sm:ms-0 sm:space-x-1">
              <QRCode className="inline-block h-3 w-3 align-middle" />
              <span className="font-mono text-[0.625rem] text-stone-500">{sch.tag}</span>
              <span className="rounded-xl border-[0.5px] border-stone-300 px-0.5 text-xs leading-none">
                {sch.status}
              </span>
            </li>
            <li className="ms-1.5 space-x-[0.688rem] sm:ms-0 sm:space-x-1">
              <Clock className="inline-block h-3 w-3 align-middle" />
              <time>
                <DateText
                  className="text-stone-400"
                  date={new Date(sch.createdAt.getTime() - 24 * 60 * 60 * 1000)}
                />{' '}
                <TimeText date={new Date(sch.createdAt.getTime() - 24 * 60 * 60 * 1000)} />
                {` - `}
                <DateText className="text-stone-400" date={sch.createdAt} />{' '}
                <TimeText date={sch.createdAt} />
              </time>
            </li>
            {/* <li className="ms-1.5 space-x-[0.688rem] sm:ms-0 sm:space-x-1">
              <Money className="inline-block h-3 w-3 align-middle" />
              <time>
                <DateText className="text-stone-400" date={firstDonation.timestamp} />{' '}
                <TimeText date={firstDonation.timestamp} />
                {` - `}
                <DateText className="text-stone-400" date={lastDonation.timestamp} />{' '}
                <TimeText date={lastDonation.timestamp} />
              </time>
            </li> */}
          </ul>
          <p className="grow text-end">
            <span className="block text-xs">{sch.count} donations</span>
            <span className="block text-xl text-stone-700">{RM(sch.amount)}</span>
          </p>
        </section>
      </header>
      <section>
        <table className="w-full">
          <thead>
            <tr className="border-b-[0.5px] border-b-stone-300">
              <th className="ps-4 sm:ps-9">Time</th>
              <th>Donation</th>
              <th className="pe-4 sm:pe-9">Amount</th>
            </tr>
          </thead>
          <tbody>
            {sch.donations.map((donation) => (
              <tr
                key={donation.tag}
                className={clsx(
                  '[&_td]:border-b-[0.5px] [&_td]:border-b-stone-300',
                  donation.tag === tag
                    ? '[&_td]:sticky [&_td]:top-[-0.5px] [&_td]:bottom-0 [&_td]:z-10 [&_td]:bg-stone-700 [&_td]:text-stone-200'
                    : '[&_td]:bg-stone-100',
                )}
              >
                <td className="py-2 ps-4 align-middle sm:ps-9">
                  <time className="flex flex-wrap items-baseline gap-x-2 text-sm">
                    <TimeText date={donation.timestamp} />
                    <DateText
                      className="text-xs leading-none text-stone-400"
                      date={donation.timestamp}
                    />
                  </time>
                </td>
                <td className="py-2 align-middle font-mono text-[0.625rem] leading-none text-stone-500">
                  <Link href={`/track/${donation.tag}`}>{donation.tag}</Link>
                </td>
                <td className="py-2 pe-4 align-middle sm:pe-9">{RM(donation.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <footer className="flex flex-wrap items-baseline gap-y-2 px-4 py-6 sm:justify-between sm:px-9">
        <h1 className="space-x-1">
          <Link href="/">
            <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
            <span className="hidden font-bold tracking-[-0.5] text-blue-700 sm:inline">DonAid</span>
          </Link>
          <span className="hidden sm:inline">Settlement Schedule</span>
          <span className="hidden text-xs sm:inline">v0</span>
        </h1>
        <p className="space-x-1 text-sm text-stone-500">
          <TimeText date={sch.updatedAt} />
          <span>{` · `}</span>
          <DateText date={sch.updatedAt} />
        </p>
      </footer>
    </>
  );
}
