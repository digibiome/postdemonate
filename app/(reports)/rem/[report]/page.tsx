import DonaidSmall from '@/components/graphics/donaidSmall';
import Link from 'next/link';
import Image from 'next/image';
import QRCode from '@/components/graphics/qrCode';
import Clock from '@/components/graphics/clock';
import Money from '@/components/graphics/money';
import { report } from '@/services/remittance';
import TimeText from '@/components/reports/time-text';
import DateText from '@/components/reports/date-text';
import { formatTimestamp, ID, RM } from '@/libraries/utilities';

export default async function RemittanceReport({
  params,
}: {
  params: Promise<{ report: string }>;
}) {
  const reportId = Number(decodeURIComponent((await params).report));
  const rem = await report(reportId);
  if (!rem) {
    return;
  }
  const remTag = `REM-KUL-${rem.merchant.tag}-${formatTimestamp(rem.createdAt)}`;
  const acknowledgementCount = rem.acknowledgements.length;
  const firstDonation = rem.acknowledgements[0].donations[0];
  const lastDonation =
    rem.acknowledgements[acknowledgementCount - 1].donations[
      rem.acknowledgements[acknowledgementCount - 1].donations.length - 1
    ];
  return (
    <>
      <header className="grid gap-4 px-4 pt-6 sm:px-9">
        <header className="flex flex-wrap justify-between gap-y-2">
          <h1 className="space-x-1">
            <Link
              className="ms-0.5 space-x-2 sm:ms-0 sm:space-x-1"
              href={`${process.env.NEXT_PUBLIC_HOME_URL}`}
            >
              <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
              <span className="font-bold tracking-[-0.5] text-blue-700">DonAid</span>
            </Link>
            <span>Remittance Advice</span>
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
              <span className="font-mono text-[0.625rem] text-stone-500">{remTag}</span>
              <span className="rounded-xl border-[0.5px] border-stone-300 px-0.5 text-xs leading-none">
                {rem.status}
              </span>
            </li>
            <li className="ms-1.5 space-x-[0.688rem] sm:ms-0 sm:space-x-1">
              <Clock className="inline-block h-3 w-3 align-middle" />
              <time>
                <DateText
                  className="text-stone-400"
                  text={rem.acknowledgements[0].timestamp.toISOString()}
                />{' '}
                <TimeText text={rem.acknowledgements[0].timestamp.toISOString()} />
                {` - `}
                <DateText
                  className="text-stone-400"
                  text={rem.acknowledgements[acknowledgementCount - 1].updatedAt.toISOString()}
                />{' '}
                <TimeText
                  text={rem.acknowledgements[acknowledgementCount - 1].updatedAt.toISOString()}
                />
              </time>
            </li>
            <li className="ms-1.5 space-x-[0.688rem] sm:ms-0 sm:space-x-1">
              <Money className="inline-block h-3 w-3 align-middle" />
              <time>
                <DateText className="text-stone-400" text={firstDonation.timestamp.toISOString()} />{' '}
                <TimeText text={firstDonation.timestamp.toISOString()} />
                {` - `}
                <DateText
                  className="text-stone-400"
                  text={lastDonation.timestamp.toISOString()}
                />{' '}
                <TimeText text={lastDonation.timestamp.toISOString()} />
              </time>
            </li>
          </ul>
          <div className="grow text-end">
            <p>
              <span className="text-xs leading-none">{rem.count} donations</span>
              <span>{` ${RM(rem.amount || 0)}`}</span>
            </p>
            <p>
              <span className="text-xs leading-none">Credit</span>
              <span>{` RM 0.00`}</span>
            </p>
            <p>
              <span className="block text-xs">Amount Payable</span>
              <span className="block text-xl text-stone-700">
                <span className="text-xs leading-none text-stone-500">
                  Due by <DateText text={rem.dueBy?.toISOString() || new Date().toISOString()} />
                </span>{' '}
                {RM(rem.amount || 0)}
              </span>
            </p>
          </div>
        </section>
      </header>
      <section>
        <table className="w-full">
          <thead>
            <tr className="border-b-[0.5px] border-b-stone-300">
              <th className="ps-4 sm:ps-9">Time</th>
              <th>Acknowledgement Report</th>
              <th className="pe-4 sm:pe-9">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rem.acknowledgements.map((acknowledgement) => (
              <tr
                key={acknowledgement.id}
                className="border-b-[0.5px] border-b-stone-300 bg-stone-100"
              >
                <td className="py-2 ps-4 align-middle sm:ps-9">
                  <time className="flex flex-wrap items-baseline gap-x-2 text-sm">
                    <TimeText text={acknowledgement.timestamp.toISOString()} />
                    <DateText
                      className="text-xs leading-none text-stone-400"
                      text={acknowledgement.timestamp.toISOString()}
                    />
                  </time>
                </td>
                <td className="py-2 align-middle font-mono text-[0.625rem] leading-none text-stone-500">
                  <Link href={`/ack/${acknowledgement.id}`}>
                    ACK-KUL-{rem.merchant.tag}-{acknowledgement.partnership.campaign.tag}-
                    {acknowledgement.partnership.campaign.charity.tag}-
                    {formatTimestamp(acknowledgement.timestamp)}
                  </Link>
                </td>
                <td className="py-2 pe-4 align-middle sm:pe-9">
                  {RM(acknowledgement.amount || 0)}
                </td>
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
          <span className="hidden sm:inline">Remittance Report</span>
          <span className="hidden text-xs sm:inline">v0</span>
        </h1>
        <p className="space-x-1 text-sm text-stone-500">
          <TimeText text={rem.updatedAt.toISOString()} />
          <span>{` · `}</span>
          <DateText text={rem.updatedAt.toISOString()} />
        </p>
      </footer>
    </>
  );
}
