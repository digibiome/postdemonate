import Link from 'next/link';
import Image from 'next/image';
import DonaidSmall from '@/components/graphics/donaidSmall';
import QRCode from '@/components/graphics/qrCode';
import Clock from '@/components/graphics/clock';
import TimeText from '@/components/reports/time-text';
import DateText from '@/components/reports/date-text';
import { report } from '@/services/remittance';
import { ID, RM } from '@/libraries/utilities';
import News from '@/components/graphics/news';
import clsx from 'clsx';
// import Forward from '@/components/graphics/forward';
// import PrintButton from '@/components/reports/print-button';
// import ShareButton from '@/components/reports/share-button';
// import { RemittanceStatus } from '@prisma/client';
import PopoverContextProvider from '@/components/reports/context';
import Start from '@/components/reports/start';
import {
  PopoverRoot,
  PopoverReference,
  Popover,
  PopoverMenu,
  PopoverMenuList,
} from '@/components/reports/popover';

export default async function RemittanceAdvice({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag: string }>;
}) {
  // get report details
  const rem = await report(decodeURIComponent((await params).report));
  if (!rem) {
    return;
  }
  // check for highlighted ack
  const tag = decodeURIComponent((await searchParams).tag);
  console.log('tag', tag);

  // calculate report details
  const acknowledgementCount = rem.acknowledgements.length;
  return (
    <PopoverContextProvider>
      {/* above the fold */}
      <div className="grid h-lvh grid-rows-[auto_auto_minmax(0,1fr)]">
        {/* visual header */}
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
                  Remittance Advice <span className="text-xs">v0</span>
                </PopoverReference>
                <Popover>
                  <h2 className="font-semibold">Introduction</h2>
                  <p>
                    A remittance advice sums all donation acknowledgement reports for a charity
                    campaign accepted by a fundraising partner within time period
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
              <tbody className="grid grid-cols-[auto_1fr] items-baseline gap-y-2 self-start pt-5 pb-2.5 font-mono text-xs leading-none">
                <tr className="contents">
                  <th className="flex items-baseline gap-1 py-1 ps-4 md:ps-9">
                    <QRCode className="box-content h-3 w-3 self-center px-1.5" />
                    <span className="hidden pe-6 sm:inline">ID</span>
                  </th>
                  <td className="px-0 py-1 font-mono break-all text-stone-500">{rem.tag}</td>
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
                          The time period between the first recorded acknowledgement report opened
                          and the last recorded acknowledgement report closed
                        </p>
                        <PopoverMenu>
                          <PopoverMenuList step="start">Dismiss</PopoverMenuList>
                          <PopoverMenuList step="status" primary>
                            1/4 · Next
                          </PopoverMenuList>
                        </PopoverMenu>
                      </Popover>
                    </th>
                  </PopoverRoot>
                  <td className="border-y border-y-stone-300 py-1 font-mono leading-tight text-stone-500">
                    <time>
                      <DateText
                        className="text-stone-400"
                        date={rem.acknowledgements[0].createdAt}
                      />{' '}
                      <TimeText date={rem.acknowledgements[0].createdAt} />
                      {' - '}
                      <br className="xs:hidden inline" />
                      <DateText
                        className="text-stone-400"
                        date={rem.acknowledgements[acknowledgementCount - 1].closedAt || new Date()}
                      />{' '}
                      <TimeText
                        date={rem.acknowledgements[acknowledgementCount - 1].closedAt || new Date()}
                      />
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
                            <h4 className="font-bold">Issued</h4>
                            <p>
                              All donations acknowledged within the specified period by the
                              fundraising partner have been summed up and documented
                            </p>
                          </li>
                          <li>
                            <h4 className="font-bold">Notified</h4>
                            <p>
                              The fundraising partner has been informed about the expected
                              remittance of total donation amount to the trustees
                            </p>
                          </li>
                          <li>
                            <h4 className="font-bold">Received</h4>
                            <p>
                              DonAid has verified the total donation amount received by the trustees
                              from the fundraising partner. Refer the settlement advice linked next
                              to the status for further audit trail
                            </p>
                          </li>
                          <li>
                            <h4 className="font-bold">Announced</h4>
                            <p>
                              All trackers following this donation have been informed about the
                              remittance from the fundraising partner to the trustees
                            </p>
                          </li>
                        </ul>
                        <PopoverMenu>
                          <PopoverMenuList step="start">Dismiss</PopoverMenuList>
                          <PopoverMenuList step="partner" primary>
                            2/4 · Next
                          </PopoverMenuList>
                        </PopoverMenu>
                      </Popover>
                    </th>
                  </PopoverRoot>
                  <td className="flex min-w-0 items-baseline gap-1 px-0 py-1 font-mono text-stone-500">
                    <span className="rounded-full bg-stone-600 px-1.5 py-0.5 text-stone-300 uppercase">
                      {rem.status}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
            <h1 className="xs:pb-6 flex items-end gap-2 border-t border-t-stone-300 px-4 py-4 md:ps-9 md:pe-0 md:pb-10.25">
              <picture className="grid aspect-square">
                <Image
                  className="size-6 rounded-xl border border-stone-300 bg-white object-contain p-1"
                  src={`/assets/merchants/${rem.merchant.slug}/logo.png`}
                  alt="Merchant"
                  width={32}
                  height={32}
                />
              </picture>
              <span className="block text-xs leading-none text-stone-400">
                Merchant {ID(rem.merchant.id)}
                <PopoverRoot step="partner">
                  <PopoverReference
                    tag="span"
                    className="xs:text-2xl block text-xl leading-none text-balance text-stone-600"
                  >
                    {rem.merchant.name}
                  </PopoverReference>
                  <Popover>
                    <h2 className="font-semibold">Partner</h2>
                    <p>The fundraising partner collecting donations</p>
                    <PopoverMenu>
                      <PopoverMenuList step="start">Dismiss</PopoverMenuList>
                      <PopoverMenuList step="total" primary>
                        3/4 · Next
                      </PopoverMenuList>
                    </PopoverMenu>
                  </Popover>
                </PopoverRoot>
              </span>
            </h1>
          </header>
          <aside className="grid grid-rows-[auto_auto_1fr] content-start justify-items-start gap-y-2.25 ps-4 md:grid-cols-1 md:justify-items-end md:ps-0 md:pe-9 md:pb-5">
            <p className="flex-row-reverse items-baseline gap-1 md:inline-flex">
              <span>{` ${RM(rem.amount)}`}</span>{' '}
              <span className="text-xs leading-none text-nowrap text-stone-500">
                {rem.count} donations
              </span>
            </p>
            <p className="flex-row-reverse items-baseline gap-1 md:inline-flex">
              <span>{` RM 0.00`}</span>{' '}
              <span className="text-xs leading-none text-stone-500">Credit</span>
            </p>
            <PopoverRoot step="total">
              <p className="self-end py-4 md:text-end">
                <span className="block text-xs">Amount Payable</span>
                <PopoverReference
                  tag="span"
                  className="block flex-row-reverse items-baseline gap-1 text-xl text-stone-700 md:flex"
                >
                  {RM(rem.amount)}{' '}
                  <span className="text-xs leading-none text-stone-500">
                    Due by <DateText date={rem.dueBy} />
                  </span>
                </PopoverReference>
              </p>
              <Popover>
                <h3 className="font-semibold">Total donations</h3>
                <p>The total donation amount and count listed on this report</p>
                <PopoverMenu>
                  <PopoverMenuList step="report">Restart</PopoverMenuList>
                  <PopoverMenuList step="start" primary>
                    4/4 · Dismiss
                  </PopoverMenuList>
                </PopoverMenu>
              </Popover>
            </PopoverRoot>
          </aside>
        </div>
        {/* summary */}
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
              REMittance Advice for donations accepted by {rem.merchant.name}
              <br />
              On behalf of {rem.acknowledgements[0].partnership.campaign.charity.name} /{' '}
              {rem.acknowledgements[0].partnership.campaign.name}
            </p>
            <p>
              This REM Advice lists all Acknowledgement Reports for donations accepted by{' '}
              {rem.merchant.name} on
              <br />
              Date: <DateText date={rem.createdAt} />
              <br />
              Time period: <TimeText date={rem.acknowledgements[0].createdAt} /> and{' '}
              <TimeText date={rem.createdAt} />
            </p>
            <p>
              Status
              <br />
              {rem.status === RemittanceStatus.ISSUED ||
                (rem.status === RemittanceStatus.NOTIFIED && (
                  <>
                    This REM Advice is was issued to {rem.merchant.name} at{' '}
                    <TimeText date={rem.createdAt} /> on <DateText date={rem.createdAt} />{' '}
                  </>
                ))}
            </p>
            <p>
              {rem.merchant.name} are due to remit {RM(rem.amount)} to the Trustee Clearing Account
              on <DateText date={rem.dueBy} /> quoting transaction reference {rem.tag}
            </p>
            <p>
              Total number of ACK reports in this REM Advice {acknowledgementCount}
              <br />
              Total values of donations itemized in those ACK reports {RM(rem.amount)}
              <br />
              Exceptional Ledger Credits RM 0.00
              <br />
              Net amount to be remitted {RM(rem.amount)}
            </p>
          </article>
        </details> */}
        {/* report table */}
        <div className="grid max-h-full max-w-full grid-cols-1 grid-rows-1 overflow-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-[0.5px] border-b-stone-300 bg-stone-100/50">
                <th className="py-2 ps-4 sm:ps-9">Time</th>
                <th className="py-2">Acknowledgement Report</th>
                <th className="py-2 pe-4 text-end sm:pe-9">Amount</th>
              </tr>
            </thead>
            <tbody>
              {rem.acknowledgements.map((acknowledgement) => (
                <tr
                  key={acknowledgement.tag}
                  className={clsx(
                    'whitespace-nowrap [&_td]:border-b-[0.5px] [&_td]:border-b-stone-300',
                    acknowledgement.tag === tag
                      ? 'sticky top-0 bottom-0 [&_td]:sticky [&_td]:top-[-0.5px] [&_td]:bottom-0 [&_td]:z-10 [&_td]:bg-stone-700 [&_td]:text-stone-200'
                      : '[&_td]:bg-stone-100',
                  )}
                >
                  <td className="py-2 ps-4 align-middle sm:ps-9">
                    <time className="flex flex-wrap items-baseline gap-x-2 text-sm">
                      <TimeText date={acknowledgement.createdAt} />
                      <DateText
                        className="text-xs leading-none text-stone-400"
                        date={acknowledgement.createdAt}
                      />
                    </time>
                  </td>
                  <td className="py-2 align-middle font-mono text-[0.625rem] leading-none text-stone-500">
                    <Link href={`/ack/${acknowledgement.tag}`}>{acknowledgement.tag}</Link>
                  </td>
                  <td className="py-2 pe-4 align-middle sm:pe-9">
                    {RM(acknowledgement.amount || 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {/* below the fold */}
      <footer className="flex flex-wrap items-baseline gap-y-2 px-4 py-3 sm:justify-between sm:px-9">
        <h1 className="space-x-1">
          <Link href="/">
            <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
            <span className="hidden font-bold tracking-[-0.5] text-blue-700 sm:inline">DonAid</span>
          </Link>
          <span className="hidden sm:inline">Remittance Advice</span>
          <span className="hidden text-xs sm:inline">v0</span>
        </h1>
        <p className="space-x-1 text-xs text-stone-500">
          Updated at <TimeText date={rem.updatedAt} /> <DateText date={rem.updatedAt} />
        </p>
      </footer>
      <aside className="sticky bottom-4 grid justify-end px-4 py-4 sm:px-9">
        <Start />
      </aside>
    </PopoverContextProvider>
  );
}
