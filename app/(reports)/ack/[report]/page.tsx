import DonaidSmall from '@/components/graphics/donaidSmall';
import Link from 'next/link';
import Image from 'next/image';
import QRCode from '@/components/graphics/qrCode';
import Clock from '@/components/graphics/clock';
import Money from '@/components/graphics/money';
import { report } from '@/services/acknowledgment';
import TimeText from '@/components/reports/time-text';
import DateText from '@/components/reports/date-text';
import { formatTimestamp, getfutureDate, ID, RM } from '@/libraries/utilities';
import clsx from 'clsx';

export default async function AcknowledgementReport({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag: string }>;
}) {
  const reportId = Number(decodeURIComponent((await params).report));
  const tag = decodeURIComponent((await searchParams).tag);
  console.log('tag', tag);
  const ack = await report(reportId);
  if (!ack) {
    return;
  }
  const ackTag = `ACK-${ack.partnership.service.tag}-${ack.partnership.merchant.tag}-${ack.partnership.campaign.tag}-${ack.partnership.campaign.charity.tag}-${formatTimestamp(ack.timestamp)}-V${ack.partnership.service.tagVersion}`;
  const donationCount = ack.donations.length;
  const firstDonation = ack.donations[0];
  const lastDonation = ack.donations[donationCount - 1];
  const ackEnd = getfutureDate(
    ack.partnership.merchant.acknowledgementFrequency ?? '0 * * * *',
    ack.timestamp.toISOString(),
  );
  let currentAmount = 0;
  ack.donations.forEach((donation) => {
    currentAmount = currentAmount + donation.amount;
  });
  return (
    <>
      <header className="grid gap-4 px-4 pt-6 sm:px-9">
        <header className="flex flex-wrap justify-between gap-y-2">
          <h1 className="space-x-1">
            <Link
              className="ms-0.5 space-x-2 sm:ms-0 sm:space-x-1"
              href={`${process.env.NEXT_PUBLIC_DEMO_URL}`}
            >
              <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
              <span className="font-bold tracking-[-0.5] text-blue-700">DonAid</span>
            </Link>
            <span>Acknowledgement Report</span>
            <span className="text-xs">v0</span>
          </h1>
          <p className="inline-flex flex-row-reverse items-center gap-x-1 sm:flex-row">
            <span className="inline-flex flex-row-reverse items-baseline gap-x-1 sm:flex-row">
              <span className="text-xs text-stone-400">{ID(ack.partnership.merchant.id)}</span>
              <span>{ack.partnership.merchant.name}</span>
            </span>
            <Image
              className="rounded-xl border border-stone-300 bg-white p-1"
              src={`/assets/merchants/${ack.partnership.merchant.slug}/logo.png`}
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
              <span className="font-mono text-xs leading-none text-stone-500">{ackTag}</span>
              <span className="rounded-xl border-[0.5px] border-stone-400 px-1.25 text-xs leading-none">
                {ack.status}
              </span>
            </li>
            <li className="ms-1.5 space-x-[0.688rem] sm:ms-0 sm:space-x-1">
              <Clock className="inline-block h-3 w-3 align-middle" />
              <time>
                <DateText className="text-stone-400" text={ack.timestamp.toISOString()} />{' '}
                <TimeText text={ack.timestamp.toISOString()} />
                {` - `}
                <DateText className="text-stone-400" text={ackEnd} /> <TimeText text={ackEnd} />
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
          <p className="grow text-end">
            <span className="block text-xs">{donationCount} donations</span>
            <span className="block text-xl text-stone-700">{RM(ack.amount || currentAmount)}</span>
          </p>
        </section>
      </header>
      <section className="flex flex-wrap items-end justify-between gap-y-2 px-4 py-4 sm:px-9 sm:py-5">
        <h2 className="space-y-2">
          <span className="block text-xs leading-none text-stone-400">Campaign</span>
          <span className="block text-2xl leading-none">{ack.partnership.campaign.name}</span>
        </h2>
        <p className="inline-flex shrink-0 flex-row-reverse items-center gap-x-1 sm:flex-row">
          <span className="inline-flex flex-row-reverse items-baseline gap-x-1 sm:flex-row">
            <span className="text-xs text-stone-400">
              {ID(ack.partnership.campaign.charity.id)}
            </span>
            <span>{ack.partnership.campaign.charity.name}</span>
          </span>
          <Image
            className="inline-block rounded-xl border border-stone-300 bg-white p-1 align-middle"
            src={`/assets/charities/${ack.partnership.campaign.charity.slug}/logo.png`}
            alt="Charity"
            width={24}
            height={24}
          />
        </p>
      </section>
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
            {ack.donations.map((donation) => (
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
                    <TimeText text={donation.timestamp.toISOString()} />
                    <DateText
                      className="text-xs leading-none text-stone-400"
                      text={donation.timestamp.toISOString()}
                    />
                  </time>
                </td>
                <td className="py-2 align-middle font-mono text-[0.625rem] leading-none text-stone-500">
                  {donation.tag}
                </td>
                <td className="py-2 pe-4 align-middle sm:pe-9">{RM(donation.amount)}</td>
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
          <span className="hidden sm:inline">Acknowledgement Report</span>
          <span className="hidden text-xs sm:inline">v0</span>
        </h1>
        <p className="space-x-1 text-sm text-stone-500">
          <TimeText text={ack.updatedAt.toISOString()} />
          <span>{` · `}</span>
          <DateText text={ack.updatedAt.toISOString()} />
        </p>
      </footer>
    </>
  );
}
