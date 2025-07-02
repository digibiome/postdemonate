import Link from 'next/link';
import Image from 'next/image';
import DonaidSmall from '@/components/graphics/donaidSmall';
import QRCode from '@/components/graphics/qrCode';
import TimeText from '@/components/reports/time-text';
import DateText from '@/components/reports/date-text';
import { report } from '@/services/acknowledgment';
import { getFutureDate, ID, RM } from '@/libraries/utilities';
import clsx from 'clsx';
import { AcknowledgementStatus } from '@prisma/client';
import Forward from '@/components/graphics/forward';
// import PrintButton from '@/components/reports/print-button';
// import ShareButton from '@/components/reports/share-button';
import PopoverContextProvider from '@/components/reports/context';
import Start from '@/components/reports/start';
import {
  PopoverRoot,
  Popover,
  PopoverMenu,
  PopoverMenuList,
  PopoverReference,
} from '@/components/reports/popover';
import Clock from '@/components/graphics/clock';
import News from '@/components/graphics/news';

export default async function AcknowledgementReport({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag: string }>;
}) {
  // get report details
  const ack = await report(decodeURIComponent((await params).report));
  if (!ack) {
    return;
  }
  // check for highlighted donation
  const tag = decodeURIComponent((await searchParams).tag);
  console.log('tag', tag);

  // calculate report details
  const donationCount = ack.donations.length;
  const ackEnd =
    ack.closedAt ||
    getFutureDate(ack.partnership.merchant.acknowledgementFrequency ?? '0 * * * *', ack.createdAt);
  const currentAmount =
    ack.status === AcknowledgementStatus.OPEN
      ? ack.donations.reduce((sum, donation) => sum + donation.amount, 0)
      : ack.amount || 0;
  return (
    <PopoverContextProvider>
      {/* above the fold */}
      <div className="grid h-lvh grid-cols-1 grid-rows-[auto_auto_minmax(0,1fr)]">
        <div className="flex flex-col pt-6 md:flex-row">
          <header className="grid grow grid-rows-[auto_1fr_auto]">
            <nav className="xs:items-baseline flex items-center px-4 md:px-9">
              <Link className="shrink-0 text-stone-500" href="/">
                <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />{' '}
                <span className="xs:inline hidden font-bold tracking-[-0.5] text-blue-700">
                  DonAid
                </span>{' '}
                Demo
              </Link>
              <PopoverRoot step="report">
                <PopoverReference
                  tag="p"
                  className="xs:text-base ms-4 border-s border-s-stone-400 ps-4 text-sm leading-none"
                >
                  Acknowledgement Report <span className="text-xs">v0</span>
                </PopoverReference>
                <Popover>
                  <h2 className="font-semibold">Introduction</h2>
                  <p>
                    An acknowledgement report lists all donations for a charity campaign accepted by
                    a fundraising partner within a time period
                  </p>
                  <PopoverMenu>
                    <PopoverMenuList step="start">Skip</PopoverMenuList>
                    <PopoverMenuList step="period" primary>
                      Start tour
                    </PopoverMenuList>
                  </PopoverMenu>
                </Popover>
              </PopoverRoot>
            </nav>
            <table>
              <tbody className="grid grid-cols-[auto_1fr] items-baseline gap-y-2 self-start py-5 font-mono text-xs leading-none">
                <tr className="contents">
                  <th className="flex items-baseline gap-1 py-1 ps-4 md:ps-9">
                    <QRCode className="box-content h-3 w-3 self-center px-1.5" />
                    <span className="hidden pe-6 sm:inline">ID</span>
                  </th>
                  <td className="px-0 py-1 font-mono break-words text-stone-500">{ack.tag}</td>
                </tr>
                <tr className="contents">
                  <PopoverRoot step="period">
                    <th className="flex items-center gap-1 self-stretch border-y border-y-stone-300 py-1 ps-4 md:ps-9">
                      <PopoverReference tag="span">
                        <Clock className="box-content h-3 w-3 px-1.5 py-1" />
                      </PopoverReference>
                      <span className="hidden pe-6 sm:inline">Period</span>
                      <Popover>
                        <h3 className="font-semibold">Time Period</h3>
                        <p>
                          The time period between this report is opened to record donations until it
                          is then closed
                        </p>
                        <PopoverMenu>
                          <PopoverMenuList step="start">Dismiss</PopoverMenuList>
                          <PopoverMenuList step="status" primary>
                            1/6 · Next
                          </PopoverMenuList>
                        </PopoverMenu>
                      </Popover>
                    </th>
                  </PopoverRoot>
                  <td className="border-y border-y-stone-300 py-1 font-mono leading-tight text-stone-500">
                    <time>
                      <DateText className="text-stone-400" date={ack.createdAt} />{' '}
                      <TimeText date={ack.createdAt} />
                      {' - '}
                      <br className="xs:hidden inline" />
                      <DateText className="text-stone-400" date={ackEnd} />{' '}
                      <TimeText date={ackEnd} />
                    </time>
                  </td>
                </tr>
                <tr className="contents">
                  <PopoverRoot step="status">
                    <th className="flex items-baseline gap-1 py-1 ps-4 md:ps-9">
                      <PopoverReference tag="span" className="self-center">
                        <News className="box-content h-3 w-3 px-1.5" />
                      </PopoverReference>
                      <span className="hidden pe-6 sm:inline">Status</span>
                      <Popover>
                        <h3 className="font-semibold">Report Status</h3>
                        <ul>
                          <li>
                            <h4 className="font-bold">Open</h4>
                            <p>
                              The report is still open to log incoming donations. It will close at
                              the end of the specified time period
                            </p>
                          </li>
                          <li>
                            <h4 className="font-bold">Closed</h4>
                            <p>
                              When the report is closed from logging incoming donations, it will
                              later be compiled with other acknowledgement reports in a remittance
                              advice
                            </p>
                          </li>
                          <li>
                            <h4 className="font-bold">Issued</h4>
                            <p>
                              The report has been compiled in a remittance advice linked next to the
                              report status for the fundraising partner to send the total donation
                              amount to the trustees
                            </p>
                          </li>
                          <li>
                            <h4 className="font-bold">Remitted</h4>
                            <p>
                              The trustees have received the total donation amount. Refer the
                              remittance advice for further audit trail
                            </p>
                          </li>
                        </ul>
                        <PopoverMenu>
                          <PopoverMenuList step="start">Dismiss</PopoverMenuList>
                          <PopoverMenuList step="campaign" primary>
                            2/6 · Next
                          </PopoverMenuList>
                        </PopoverMenu>
                      </Popover>
                    </th>
                  </PopoverRoot>
                  <td className="flex min-w-0 items-baseline gap-1 px-0 py-1 font-mono text-stone-500">
                    <span className="rounded-full bg-stone-600 px-1.5 py-0.5 text-stone-300 uppercase">
                      {ack.status}
                    </span>{' '}
                    <Link
                      className="flex max-w-max flex-1 items-baseline overflow-hidden"
                      href={`/rem/${ack.remittanceTag}?tag=${ack.tag}`}
                    >
                      <span className="min-w-0 flex-1 overflow-hidden overflow-ellipsis whitespace-nowrap">
                        {ack.remittanceTag}
                      </span>
                      <Forward className="size-2.25 self-center" />
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
            <PopoverRoot step="campaign">
              <PopoverReference
                tag="h1"
                className="xs:mb-6 mb-4 max-w-max space-y-2 px-4 sm:mb-10.25 md:ps-9 md:pe-0"
              >
                <span className="block text-xs leading-none text-stone-400">Campaign</span>
                <span className="xs:text-2xl block text-xl leading-none text-balance">
                  {ack.partnership.campaign.name}
                </span>
              </PopoverReference>
              <Popover>
                <h2 className="font-semibold">Campaign name</h2>
                <p>
                  A fundraising partner accepts donations for a specific campaign organised by a
                  charity
                </p>
                <PopoverMenu>
                  <PopoverMenuList step="start">Dismiss</PopoverMenuList>
                  <PopoverMenuList step="partner" primary>
                    3/6 · Next
                  </PopoverMenuList>
                </PopoverMenu>
              </Popover>
            </PopoverRoot>
          </header>
          <aside className="contents">
            <dl className="s xs:grid-cols-[1fr_auto] grid justify-items-start ps-4 md:grid-cols-1 md:justify-items-end md:ps-0 md:pe-9">
              <div className="xs:col-[1] xs:row-[1]" aria-labelledby="from">
                <dt id="from" className="sr-only">
                  From
                </dt>
                <dd className="flex flex-row-reverse gap-x-1.5 md:flex-row">
                  <div className="xs:text-end grid justify-items-start gap-y-1 pt-1.5 md:justify-items-end">
                    {ack.partnership.merchant.name}
                    <div className="flex flex-row-reverse items-baseline gap-1 text-xs leading-none text-stone-400 md:flex-row">
                      {ID(ack.partnership.merchant.id)}
                      <PopoverRoot step="partner">
                        <PopoverReference
                          tag="span"
                          className="rounded-full border border-stone-300 px-1.5 py-0.5 text-start text-stone-500 uppercase"
                        >
                          Merchant
                        </PopoverReference>
                        <Popover>
                          <h3 className="font-semibold">Partner</h3>
                          <p>The fundraising partner collecting donations</p>
                          <PopoverMenu>
                            <PopoverMenuList step="start">Dismiss</PopoverMenuList>
                            <PopoverMenuList step="total" primary>
                              4/6 · Next
                            </PopoverMenuList>
                          </PopoverMenu>
                        </Popover>
                      </PopoverRoot>
                    </div>
                  </div>
                  <picture className="grid shrink-0">
                    <Image
                      className="rounded-xl border border-stone-300 bg-white p-1"
                      src={`/assets/merchants/${ack.partnership.merchant.slug}/logo.png`}
                      alt="Merchant"
                      width={32}
                      height={32}
                    />
                  </picture>
                </dd>
              </div>
              <div
                aria-labelledby="progress"
                className="xs:col-[2] xs:row-[1/3] xs:justify-self-end xs:content-end xs:justify-items-end xs:py-4 row-[3] grid gap-2 pe-4 pb-4 md:col-auto md:row-auto md:me-4 md:content-center md:border-e md:border-e-stone-300 md:pe-5.5"
              >
                <dt id="progress" className="text-xs leading-none text-stone-400">
                  Report total
                </dt>
                <dd className="xs:justify-items-end grid gap-0.5">
                  <p className="block text-xl leading-none text-stone-700">{RM(currentAmount)}</p>
                  <PopoverRoot step="total">
                    <PopoverReference tag="p" className="block text-xs leading-none">
                      {donationCount} donations
                    </PopoverReference>
                    <Popover>
                      <h3 className="font-semibold">Total donations</h3>
                      <p>The total donation amount and count listed on this report</p>
                      <PopoverMenu>
                        <PopoverMenuList step="start">Dismiss</PopoverMenuList>
                        <PopoverMenuList step="charity" primary>
                          5/6 · Next
                        </PopoverMenuList>
                      </PopoverMenu>
                    </Popover>
                  </PopoverRoot>
                </dd>
              </div>
              <div className="xs:col-[1] xs:row-[2] md:col-auto md:row-auto" aria-labelledby="to">
                <dt id="to" className="sr-only">
                  To
                </dt>
                <dd className="flex flex-row-reverse gap-x-1.5 py-3 md:flex-row">
                  <div className="xs:text-end grid justify-items-start gap-y-1 pt-1.5 md:justify-items-end">
                    {ack.partnership.campaign.charity.name}
                    <div>
                      {ID(ack.partnership.campaign.charity.id)}
                      <PopoverRoot step="charity">
                        <PopoverReference
                          tag="span"
                          className="rounded-full border border-stone-300 px-1.5 py-0.5 text-start text-stone-500 uppercase"
                        >
                          Charity
                        </PopoverReference>
                        <Popover>
                          <h3 className="font-semibold">Charity</h3>
                          <p>The charity organising this campaign</p>
                          <PopoverMenu>
                            <PopoverMenuList step="report">Restart</PopoverMenuList>
                            <PopoverMenuList step="start" primary>
                              6/6 · Dismiss
                            </PopoverMenuList>
                          </PopoverMenu>
                        </Popover>
                      </PopoverRoot>
                    </div>
                  </div>
                  <picture className="grid shrink-0">
                    <Image
                      className="rounded-xl border border-stone-300 bg-white p-1"
                      src={`/assets/charities/${ack.partnership.campaign.charity.slug}/logo.png`}
                      alt="Charity"
                      width={32}
                      height={32}
                    />
                  </picture>
                </dd>
              </div>
            </dl>
          </aside>
        </div>
        {/* <details open className="group text-sm leading-normal text-stone-500">
            <summary className="flex items-center gap-0.5 border-y border-y-stone-300 bg-stone-100/50 px-4 py-1.5 text-xs md:px-9">
              <h2>Summary</h2>
              <Forward className="size-3.5 self-center rounded-full border border-stone-300 p-0.5 transition group-open:rotate-90" />
              <menu className="ms-auto flex gap-2">
                <li>
                  <ShareButton
                    caption="Acknowledgement Report"
                    className="rounded-xl border border-stone-300 px-2 py-1"
                  />
                </li>
                <li>
                  <PrintButton className="rounded-xl border border-stone-300 px-2 py-1" />
                </li>
              </menu>
            </summary>
            <article className="grid gap-y-2 border-b border-b-stone-300 bg-stone-100 px-4 py-2 md:px-9 md:py-4">
              <p>
                ACK Report for donations accepted by {ack.partnership.merchant.name}
                <br />
                On behalf of {ack.partnership.campaign.charity.name} / {ack.partnership.campaign.name}
              </p>
              <p>
                This report lists all donations Acknowledged on <DateText date={ack.createdAt} />
                <br />
                Between <TimeText date={ack.createdAt} /> and <TimeText date={ackEnd} />
              </p>
              <p>
                ACK report status
                <br />
                {ack.status === AcknowledgementStatus.OPEN && (
                  <>
                    This ACK Report is still OPEN for additional donations until{' '}
                    <DateText date={ackEnd} /> <TimeText date={ackEnd} />
                  </>
                )}
                {ack.status === AcknowledgementStatus.CLOSED && (
                  <>
                    This ACK Report is now closed and will not accept any more donations.
                    <br />
                    It will be included in the next Remittance Advice.
                  </>
                )}
                {ack.status === AcknowledgementStatus.ISSUED ||
                  (ack.status === AcknowledgementStatus.REMITTED && (
                    <>
                      This ACK Report is now closed, and is included in Remittance Advice Ref:{' '}
                      {ack.remittanceTag}
                    </>
                  ))}
              </p>
              <p>
                Total number of donations {donationCount} <br />
                Total amount {RM(currentAmount)}
              </p>
            </article>
          </details> */}
        <section className="grid grid-rows-[auto_minmax(0,1fr)]">
          <div className="max-h-full max-w-full overflow-auto">
            <table className="w-full">
              <thead>
                <tr className="border-y-[0.5px] border-y-stone-300 bg-stone-100/50">
                  <th className="py-2 ps-4 md:ps-9">Time</th>
                  <th className="py-2">Donation</th>
                  <th className="py-2 pe-4 text-end md:pe-9">Amount</th>
                </tr>
              </thead>
              <tbody>
                {ack.donations.map((donation) => (
                  <tr
                    key={donation.tag}
                    className={clsx(
                      'whitespace-nowrap [&_td]:border-b-[0.5px] [&_td]:border-b-stone-300',
                      donation.tag === tag
                        ? '[&_td]:sticky [&_td]:top-[-0.5px] [&_td]:bottom-0 [&_td]:z-10 [&_td]:bg-stone-700 [&_td]:text-stone-200'
                        : '[&_td]:bg-stone-100',
                    )}
                  >
                    <td className="py-2 ps-4 align-middle md:ps-9">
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
                    <td className="py-2 pe-4 text-end align-middle md:pe-9">
                      {RM(donation.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      {/* below the fold */}
      <footer className="flex flex-wrap items-baseline gap-y-2 px-4 py-6 sm:justify-between sm:px-9">
        <h1 className="space-x-1">
          <Link href="/">
            <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
            <span className="hidden font-bold tracking-[-0.5] text-blue-700 sm:inline">DonAid</span>
          </Link>
          <span className="hidden sm:inline">Acknowledgement Report</span>
          <span className="hidden text-xs sm:inline">v0</span>
        </h1>
        <p className="space-x-1 font-mono text-xs leading-none text-stone-500 sm:text-sm">
          <span className="text-stone-400 italic">Last update: </span>
          <TimeText date={ack.updatedAt} /> <DateText date={ack.updatedAt} />
        </p>
      </footer>
      <aside className="sticky bottom-4 grid justify-end px-4 py-4 sm:px-9">
        <Start />
      </aside>
    </PopoverContextProvider>
  );
}
