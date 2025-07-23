import Link from 'next/link';
import Image from 'next/image';
import DonaidSmall from '@/components/graphics/donaidSmall';
import QRCode from '@/components/graphics/qrCode';
import TimeText from '@/components/reports/time-text';
import DateText from '@/components/reports/date-text';
import { report } from '@/services/acknowledgment';
import { ID, RM } from '@/libraries/utilities';
import Forward from '@/components/graphics/forward';
import PrintButton from '@/components/reports/print-button';
import ShareButton from '@/components/reports/share-button';
import ContextProvider from '@/components/reports/context';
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
import ProgressStatusButton from '@/components/reports/donation-status-button';
import ScrollToButton from '@/components/reports/scroll-to-button';
import HighlightableRow from '@/components/reports/highlightable-row';
import ScrollTopSection from '@/components/reports/scroll-top-section';
import Back from '@/components/graphics/back';
import Down from '@/components/graphics/down';
import SummaryButton from '@/components/reports/summary-button';
import SummaryDialog from '@/components/reports/summary-dialog';
import { getDate } from '../../../../libraries/utilities';
import { AcknowledgementStatus } from '@prisma/client';
import Para from '@/components/graphics/para';
import ProgressStatusDialog from '@/components/reports/donation-status-dialog';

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
  return (
    <ContextProvider>
      {tag.length > 0 && (
        <ScrollTopSection className="grid grid-cols-[1fr_auto_1fr] items-center px-2.75 py-2 text-xs sm:px-7.75">
          <Link
            className="inline-grid items-center justify-self-start rounded-xl border border-stone-300 p-2 hover:bg-stone-300/50"
            href={`/donations/${tag}`}
          >
            <Back className="inline-block size-[1em] align-middle" />
            <span className="sr-only">Back to tracking</span>
          </Link>
          <ScrollToButton className="inline-flex items-center gap-x-0.5 rounded-xl border border-stone-300 px-2 py-1 hover:bg-stone-300/50">
            Scroll to donation
            <Down className="inline-block size-[1em] align-middle" />
          </ScrollToButton>
        </ScrollTopSection>
      )}
      <header className="flex flex-col pt-6 md:flex-row">
        <section aria-label="Report details" className="grid grow grid-rows-[auto_1fr_auto]">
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
                  An acknowledgement report lists all donations for a charity campaign accepted by a
                  fundraising partner within a time period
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
                          1/7 · Next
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
                    <DateText className="text-stone-400" date={ack.closedAt} />{' '}
                    <TimeText date={ack.closedAt} />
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
                            The report is still open to log incoming donations. It will close at the
                            end of the specified time period
                          </p>
                        </li>
                        <li>
                          <h4 className="font-bold">Closed</h4>
                          <p>
                            When the report is closed from logging incoming donations, it will later
                            be compiled with other acknowledgement reports in a remittance advice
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
                          2/7 · Next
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
                    href={`/rem/${ack.remittanceTag}?tag=${ack.tag}${tag && `&donation=${tag}`}`}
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
                  3/7 · Next
                </PopoverMenuList>
              </PopoverMenu>
            </Popover>
          </PopoverRoot>
        </section>
        <section aria-label="Partnership details" className="contents">
          <dl className="s xs:grid-cols-[1fr_auto] grid justify-items-start ps-4 md:grid-cols-1 md:justify-items-end md:ps-0 md:pe-9">
            <div aria-labelledby="from" className="xs:col-[1] xs:row-[1]">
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
                            4/7 · Next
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
                <p className="block text-xl leading-none text-stone-700">{RM(ack.amount)}</p>
                <PopoverRoot step="total">
                  <PopoverReference tag="p" className="block text-xs leading-none">
                    {ack.count} donations
                  </PopoverReference>
                  <Popover>
                    <h3 className="font-semibold">Total donations</h3>
                    <p>The total donation amount and count listed on this report</p>
                    <PopoverMenu>
                      <PopoverMenuList step="start">Dismiss</PopoverMenuList>
                      <PopoverMenuList step="charity" primary>
                        5/7 · Next
                      </PopoverMenuList>
                    </PopoverMenu>
                  </Popover>
                </PopoverRoot>
              </dd>
            </div>
            <div aria-labelledby="to" className="xs:col-[1] xs:row-[2] md:col-auto md:row-auto">
              <dt id="to" className="sr-only">
                To
              </dt>
              <dd className="flex flex-row-reverse gap-x-1.5 py-3 md:flex-row">
                <div className="xs:text-end grid justify-items-start gap-y-1 pt-1.5 md:justify-items-end">
                  {ack.partnership.campaign.charity.name}
                  <div className="text-xs text-stone-400">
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
                          <PopoverMenuList step="start">Dismiss</PopoverMenuList>
                          <PopoverMenuList step="donation" primary>
                            6/7 · Next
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
        </section>
      </header>
      <main className="grow">
        {Object.keys(ack.donations).map((date, dateIndex) => (
          <details key={date} className="group grid grid-rows-[auto_1fr] print:contents" open>
            <summary className="flex items-center gap-0.5 py-1.5 text-xs">
              <span className="flex-1 border-b border-b-stone-300"></span>
              <Forward className="size-3.5 self-center rounded-full border border-stone-300/50 p-0.5 transition group-open:rotate-90" />
              {date}
              <span className="flex-1 border-b border-b-stone-300"></span>
            </summary>
            <div className="xs:overflow-visible max-h-full max-w-full overflow-auto print:contents">
              <table className="w-full">
                <thead>
                  <tr className="border-y-[0.5px] border-y-stone-300 bg-stone-100/50">
                    <th className="py-2 ps-4 md:ps-9">Time</th>
                    <th className="py-2">Donation</th>
                    <th className="py-2 pe-4 text-end md:pe-9">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {ack.donations[date]?.map((donation, donationIndex) => (
                    <HighlightableRow key={donation.tag} tag={donation.tag}>
                      <td className="py-2 ps-4 align-middle md:ps-9">
                        <time>
                          <TimeText date={donation.timestamp} />
                        </time>
                      </td>
                      {donationIndex === 0 && dateIndex === 0 ? (
                        <PopoverRoot step="donation">
                          <PopoverReference
                            tag="td"
                            className="w-full py-2 align-middle leading-none text-stone-500"
                          >
                            <ProgressStatusButton
                              className="grid w-full grid-flow-col grid-cols-1 items-baseline pe-4 text-start"
                              tag={donation.tag}
                            >
                              <span className="absolute inset-0"></span>
                              <span className="overflow-x-hidden font-mono text-[0.75rem] overflow-ellipsis whitespace-nowrap">
                                {donation.tag}
                              </span>
                              <span className="sr-only text-xs italic print:hidden [button:hover>&]:not-sr-only">
                                View status
                              </span>
                            </ProgressStatusButton>
                            <Popover>
                              <h3 className="font-semibold">Donation</h3>
                              <p>Tap to view donation details</p>
                              <PopoverMenu>
                                <PopoverMenuList step="report">Restart</PopoverMenuList>
                                <PopoverMenuList step="start" primary>
                                  7/7 · Dismiss
                                </PopoverMenuList>
                              </PopoverMenu>
                            </Popover>
                          </PopoverReference>
                        </PopoverRoot>
                      ) : (
                        <td className="w-full py-2 align-middle leading-none text-stone-500">
                          <ProgressStatusButton
                            className="grid w-full grid-flow-col grid-cols-1 items-baseline pe-4 text-start"
                            tag={donation.tag}
                          >
                            <span className="absolute inset-0"></span>
                            <span className="overflow-x-hidden font-mono text-[0.75rem] overflow-ellipsis whitespace-nowrap">
                              {donation.tag}
                            </span>
                            <span className="sr-only text-xs italic print:hidden [button:hover>&]:not-sr-only">
                              View status
                            </span>
                          </ProgressStatusButton>
                        </td>
                      )}
                      <td className="py-2 pe-4 text-end align-middle md:pe-9">
                        {RM(donation.amount)}
                      </td>
                    </HighlightableRow>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        ))}
        <ProgressStatusDialog />
      </main>
      <footer className="sticky bottom-0 flex max-w-full gap-2 overflow-x-auto bg-gradient-to-t from-stone-200 via-stone-200 to-stone-200/0 px-4 py-5 text-sm sm:px-5 print:hidden">
        <SummaryButton className="flex flex-grow items-center gap-2 rounded-xl border border-stone-300 bg-stone-200 px-3 py-1 text-start sm:px-4">
          <Para className="size-[1em]" />
          <span className="w-0 min-w-full overflow-x-hidden overflow-ellipsis whitespace-nowrap">
            Report Summary
          </span>
        </SummaryButton>
        <ShareButton
          className="rounded-xl border border-stone-300 bg-stone-200 px-2 py-1"
          caption="Acknowledgement Report"
        />
        <PrintButton className="rounded-xl border border-stone-300 bg-stone-200 px-2 py-1" />
        <Start className="rounded-xl bg-stone-700 px-3 py-1 text-stone-300 sm:px-4" />
        <SummaryDialog className="grid gap-y-2 px-4 py-5 leading-[1.35] text-stone-600 sm:max-w-md">
          <h2 className="font-semibold">Acknowledgement Report Summary</h2>
          <p>Report reference: {ack.tag}</p>
          <p>
            This report lists all donations that have been acknowledged by{' '}
            {ack.partnership.merchant.name} on behalf of {ack.partnership.campaign.charity.name} for{' '}
            {ack.partnership.campaign.name} Campaign on {getDate(ack.createdAt)} between{' '}
            <TimeText date={ack.createdAt} /> and <TimeText date={ack.closedAt} />
          </p>
          {ack.status === AcknowledgementStatus.OPEN && (
            <p>
              This acknowledgement report is still open to log incoming donations until{' '}
              <TimeText date={ack.closedAt} />
            </p>
          )}
          {ack.status === AcknowledgementStatus.CLOSED && (
            <p>
              This acknowledgment report is closed from logging incoming donations. The total number
              of donations acknowledged upon closing is {ack.count} donations, and the total amount
              received is
              {RM(ack.amount)}. It will later be compiled with other acknowledgement reports in one
              remittance advice.
            </p>
          )}
          {ack.status === AcknowledgementStatus.ISSUED && (
            <p>
              The total number of donations acknowledged for this report is {ack.count} donations,
              and the total amount received is {RM(ack.amount)}. This acknowledgement report has
              been compiled in a remittance advice with reference{' '}
              <Link href={`/rem/${ack.remittanceTag}`}>{ack.remittanceTag}</Link> for the
              fundraising partner to send the total donation amount to the trustees
            </p>
          )}
          {ack.status === AcknowledgementStatus.REMITTED && (
            <p>
              The total number of donations acknowledged for this report is {ack.count} donations,
              and the total amount received is {RM(ack.amount)}. The trustees have received the
              total donation amount. Refer the remittance advice{' '}
              <Link href={`/rem/${ack.remittanceTag}`}>{ack.remittanceTag}</Link> for further audit
              trail
            </p>
          )}
        </SummaryDialog>
      </footer>
    </ContextProvider>
  );
}
