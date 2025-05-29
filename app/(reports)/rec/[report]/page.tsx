import DonaidSmall from '@/components/graphics/donaidSmall';
import Link from 'next/link';
import Image from 'next/image';
import QRCode from '@/components/graphics/qrCode';
import Clock from '@/components/graphics/clock';
import Money from '@/components/graphics/money';
import TimeText from '@/components/reports/time-text';
import DateText from '@/components/reports/date-text';
import { receipt } from '@/services/remittance';
import { ID, RM } from '@/libraries/utilities';

export default async function RemittanceReceipt({
  params,
}: {
  params: Promise<{ report: string }>;
}) {
  const rem = await receipt(decodeURIComponent((await params).report));
  if (!rem) {
    return;
  }
  const recordCount = rem.remittanceRecords.length;
  return (
    <>
      <header className="grid gap-4 px-4 pt-6 sm:px-9">
        <header className="flex flex-wrap justify-between gap-y-2">
          <h1 className="space-x-1">
            <Link className="ms-0.5 space-x-2 sm:ms-0 sm:space-x-1" href="/">
              <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
              <span className="font-bold tracking-[-0.5] text-blue-700">DonAid</span>
            </Link>
            <span>Remittance Receipt</span>
            <span className="text-xs">v0</span>
          </h1>
          <p className="inline-flex flex-row-reverse items-center gap-x-1 sm:flex-row">
            <span className="inline-flex flex-row-reverse items-baseline gap-x-1 sm:flex-row">
              <span className="text-xs text-stone-400">{ID(rem.merchant.id)}</span>
              <span>{rem.merchant.name}</span>
            </span>
            <Image
              className="rounded-xl border border-stone-300 bg-white p-1"
              src={`/assets/merchants/${rem.merchant.slug}/logo.png`}
              alt="Merchant"
              width={24}
              height={24}
            />
          </p>
        </header>
        <section className="flex flex-wrap items-end justify-between gap-y-6 text-stone-500">
          <ul className="text-sm">
            <li className="ms-1.5 space-x-[0.688rem] sm:ms-0 sm:space-x-1">
              <QRCode className="inline-block h-3 w-3 align-middle" />
              <span className="font-mono text-[0.625rem] text-stone-500">{rem.tag}</span>
              <span className="rounded-xl border-[0.5px] border-stone-300 px-0.5 text-xs leading-none">
                {rem.status}
              </span>
            </li>
            <li className="ms-1.5 space-x-[0.688rem] sm:ms-0 sm:space-x-1">
              <Clock className="inline-block h-3 w-3 align-middle" />
              <time>
                <DateText
                  className="text-stone-400"
                  date={new Date(rem.createdAt.getTime() - 12 * 60 * 60 * 1000)}
                />{' '}
                <TimeText date={new Date(rem.createdAt.getTime() - 12 * 60 * 60 * 1000)} />
                {` - `}
                <DateText className="text-stone-400" date={rem.updatedAt} />{' '}
                <TimeText date={rem.updatedAt} />
              </time>
            </li>
            <li className="ms-1.5 space-x-[0.688rem] sm:ms-0 sm:space-x-1">
              <Money className="inline-block h-3 w-3 align-middle" />
              <time>
                <DateText className="text-stone-400" date={rem.remittanceRecords[0].timestamp} />{' '}
                <TimeText date={rem.remittanceRecords[0].timestamp} />
                {` - `}
                <DateText
                  className="text-stone-400"
                  date={rem.remittanceRecords[recordCount - 1].timestamp}
                />{' '}
                <TimeText date={rem.remittanceRecords[recordCount - 1].timestamp} />
              </time>
            </li>
          </ul>
          <div className="grow text-end">
            <p>
              <span className="block text-xs">Amount Received</span>
              <span className="block text-xl text-stone-700">{RM(rem.balance)}</span>
            </p>
            <p>
              <span className="text-xs leading-none">Amount payable</span>
              <span>{RM(rem.amount)}</span>
            </p>
            <p>
              <span className="text-xs leading-none">Balance</span>
              <span>{RM(rem.balance)}</span>
            </p>
          </div>
        </section>
      </header>
      <section>
        <table className="w-full">
          <thead>
            <tr className="border-b-[0.5px] border-b-stone-300">
              <th className="ps-4 sm:ps-9">Time</th>
              <th>Remittance Record</th>
              <th className="pe-4 sm:pe-9">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rem.remittanceRecords.map((record) => (
              <tr key={record.id} className="border-b-[0.5px] border-b-stone-300 bg-stone-100">
                <td className="py-2 ps-4 align-middle sm:ps-9">
                  <time className="flex flex-wrap items-baseline gap-x-2 text-sm">
                    <TimeText date={record.timestamp} />
                    <DateText
                      className="text-xs leading-none text-stone-400"
                      date={record.timestamp}
                    />
                  </time>
                </td>
                <td className="py-2 align-middle font-mono text-[0.625rem] leading-none text-stone-500">
                  {ID(record.id)}
                </td>
                <td className="py-2 pe-4 align-middle sm:pe-9">{RM(record.bankRecord.amount)}</td>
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
          <span className="hidden sm:inline">Remittance Receipt</span>
          <span className="hidden text-xs sm:inline">v0</span>
        </h1>
        <p className="space-x-1 text-sm text-stone-500">
          <TimeText date={rem.updatedAt} />
          <span>{` · `}</span>
          <DateText date={rem.updatedAt} />
        </p>
      </footer>
    </>
  );
}
