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
import ContextProvider from '@/components/reports/context';
import Start from '@/components/reports/start';
import {
  PopoverRoot,
  PopoverReference,
  Popover,
  PopoverMenu,
  PopoverMenuList,
} from '@/components/reports/popover';
import Para from '@/components/graphics/para';
import PrintButton from '@/components/reports/print-button';
import ShareButton from '@/components/reports/share-button';
import SummaryButton from '@/components/reports/summary-button';
import SummaryDialog from '@/components/reports/summary-dialog';
import { RemittanceStatus } from '@prisma/client';
import ScrollTopSection from '@/components/reports/scroll-top-section';
import ScrollToButton from '@/components/reports/scroll-to-button';
import Down from '@/components/graphics/down';
import Back from '@/components/graphics/back';
import Forward from '@/components/graphics/forward';
import HighlightableRow from '@/components/reports/highlightable-row';

export default async function RemittanceAdvice({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag: string; donation: string }>;
}) {
  // get report details
  const rem = await report(decodeURIComponent((await params).report));
  if (!rem) {
    return;
  }
  // check for highlighted ack
  const tag = decodeURIComponent((await searchParams).tag);
  const donation = decodeURIComponent((await searchParams).donation);
  console.log('tag', tag);
  // calculate additional report details
  return (
    <ContextProvider>
      {tag.length > 0 && (
        <ScrollTopSection className="grid grid-cols-[1fr_auto_1fr] items-center px-2.75 py-2 text-xs sm:px-7.75">
          <Link
            className="inline-flex items-center justify-self-start rounded-xl border border-stone-300 p-2 hover:bg-stone-300/50"
            href={`/ack/${tag}${donation && `?donation=${donation}`}`}
          >
            <Back className="inline-block size-[1em] align-middle" />
            <span className="sr-only">Acknowledgement Report</span>
          </Link>
          <ScrollToButton className="inline-flex items-center gap-x-0.5 rounded-xl border border-stone-300 px-2 py-1 hover:bg-stone-300/50">
            Scroll to Acknowledgement Report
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
                Remittance Advice <span className="text-xs">v0</span>
              </PopoverReference>
              <Popover>
                <h2 className="font-semibold">Introduction</h2>
                <p>
                  A remittance advice states the amount due from a fundraising partner within a time
                  period to be remitted to the Trustees for auditing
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
                        Time period between the first and the last of acknowledgement reports
                        included in the remittance advice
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
                    <DateText className="text-stone-400" date={rem.acknowledgementStart} />{' '}
                    <TimeText date={rem.acknowledgementStart} />
                    {' - '}
                    <br className="xs:hidden inline" />
                    <DateText className="text-stone-400" date={rem.acknowledgementEnd} />{' '}
                    <TimeText date={rem.acknowledgementEnd} />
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
                            A remittance advice is issued summing up the donations acknowledged
                            within a time period by a fundraising partner
                          </p>
                        </li>
                        <li>
                          <h4 className="font-bold">Notified</h4>
                          <p>
                            The fundraising partner has been notified about the expected remittance
                          </p>
                        </li>
                        <li>
                          <h4 className="font-bold">Delayed</h4>
                          <p>
                            The fundraising partner is delayed from remitting the total donation
                            amount to the Trustee
                          </p>
                        </li>
                        <li>
                          <h4 className="font-bold">Received</h4>
                          <p>
                            DonAid has verified the total donation amount received by the trustees
                            from the fundraising partner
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
                        <PopoverMenuList step="campaign" primary>
                          2/7 · Next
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
        </section>
        <section aria-label="Partnership details" className="contents">
          <dl className="s xs:grid-cols-[1fr_auto] grid justify-items-start ps-4 md:grid-cols-1 md:justify-items-end md:ps-0 md:pe-9">
            <div aria-labelledby="from" className="xs:col-[1] xs:row-[1]">
              <dt id="from" className="sr-only">
                From
              </dt>
              <dd className="flex flex-row-reverse gap-x-1.5 md:flex-row">
                <div className="xs:text-end grid justify-items-start gap-y-1 pt-1.5 md:justify-items-end">
                  {rem.merchant.name}
                  <div className="flex flex-row-reverse items-baseline gap-1 text-xs leading-none text-stone-400 md:flex-row">
                    {ID(rem.merchant.id)}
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
                    src={`/assets/merchants/${rem.merchant.slug}/logo.png`}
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
                Amount payable
              </dt>
              <dd className="xs:justify-items-end grid gap-0.5">
                <p className="block text-xl leading-none text-stone-700">{RM(rem.amount)}</p>
                <PopoverRoot step="total">
                  <PopoverReference
                    tag="p"
                    className="text-end text-xs leading-none text-stone-500"
                  >
                    Due by <DateText date={rem.dueBy} />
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
          </dl>
        </section>
      </header>
      <main className="grow">
        {Object.keys(rem.acknowledgements).map((ack, ackIndex) => (
          <section key={ack}>
            {Object.keys(rem.acknowledgements[ack].campaigns).map((campaign, campaignIndex) => (
              <div key={campaign}>
                <header className="flex justify-between">
                  <h2 className="xs:pb-6 grid gap-y-1 px-4 text-xs leading-none text-stone-400 md:ps-9 md:pe-0">
                    Campaign
                    <PopoverRoot step="campaign">
                      <PopoverReference
                        tag="span"
                        className="xs:text-2xl block max-w-max text-xl leading-none text-balance text-stone-600"
                      >
                        {rem.acknowledgements[ack].campaigns[campaign].campaignName}
                      </PopoverReference>
                      <Popover>
                        <h3 className="font-semibold">Campaign</h3>
                        <p>
                          A fundraising partner accepts donations for campaigns organised by a
                          specific charity
                        </p>
                        <PopoverMenu>
                          <PopoverMenuList step="start">Dismiss</PopoverMenuList>
                          <PopoverMenuList step="partner" primary>
                            3/7 · Next
                          </PopoverMenuList>
                        </PopoverMenu>
                      </Popover>
                    </PopoverRoot>
                  </h2>
                  <div className="flex flex-row-reverse items-start gap-x-1.5 px-4 pt-3 md:flex-row md:ps-0 md:pe-9">
                    <div className="xs:text-end grid justify-items-start gap-y-1 pt-1.5 md:justify-items-end">
                      {rem.acknowledgements[ack].charityName}
                      <span className="text-xs text-stone-400">
                        {ID(rem.acknowledgements[ack].charityId)}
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
                              <PopoverMenuList step="acknowledgement" primary>
                                6/7 · Next
                              </PopoverMenuList>
                            </PopoverMenu>
                          </Popover>
                        </PopoverRoot>
                      </span>
                    </div>
                    <picture className="grid shrink-0">
                      <Image
                        className="rounded-xl border border-stone-300 bg-white p-1"
                        src={`/assets/charities/${rem.acknowledgements[ack].charitySlug}/logo.png`}
                        alt="Charity"
                        width={32}
                        height={32}
                      />
                    </picture>
                  </div>
                </header>
                {Object.keys(rem.acknowledgements[ack].campaigns[campaign].dates).map(
                  (date, dateIndex) => (
                    <details
                      key={date}
                      className="group grid grid-rows-[auto_1fr] print:contents"
                      open
                    >
                      <summary className="flex items-center gap-0.5 px-4 py-1.5 text-xs md:ps-5 md:pe-9">
                        <Forward className="size-3.5 self-center rounded-full border border-stone-300/50 p-0.5 transition group-open:rotate-90" />
                        {date}
                        <span className="flex-1 border-b border-b-stone-300"></span>
                      </summary>
                      <div>
                        <table className="w-full">
                          <thead>
                            <tr className="border-b-[0.5px] border-b-stone-300 bg-stone-100/50">
                              <th className="py-2 ps-4 sm:ps-9">Time</th>
                              <th className="py-2">Acknowledgement Report</th>
                              <th className="py-2 pe-4 text-end sm:pe-9">Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rem.acknowledgements[ack].campaigns[campaign].dates[date].map(
                              (acknowledgement, acknowledgementIndex) => (
                                <HighlightableRow
                                  key={acknowledgement.tag}
                                  tag={acknowledgement.tag}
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
                                  {ackIndex === 0 &&
                                  campaignIndex === 0 &&
                                  dateIndex === 0 &&
                                  acknowledgementIndex === 0 ? (
                                    <PopoverRoot step="acknowledgement">
                                      <PopoverReference
                                        tag="td"
                                        className="py-2 align-middle font-mono text-[0.625rem] leading-none text-stone-500"
                                      >
                                        <Link href={`/ack/${acknowledgement.tag}`}>
                                          {acknowledgement.tag}
                                        </Link>
                                      </PopoverReference>
                                    </PopoverRoot>
                                  ) : (
                                    <td className="py-2 align-middle font-mono text-[0.625rem] leading-none text-stone-500">
                                      <Link href={`/ack/${acknowledgement.tag}`}>
                                        {acknowledgement.tag}
                                      </Link>
                                    </td>
                                  )}
                                  <td className="py-2 pe-4 align-middle sm:pe-9">
                                    {RM(acknowledgement.amount || 0)}
                                  </td>
                                </HighlightableRow>
                              ),
                            )}
                          </tbody>
                        </table>
                      </div>
                    </details>
                  ),
                )}
              </div>
            ))}
          </section>
        ))}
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
          caption="Remittance Advice"
        />
        <PrintButton className="rounded-xl border border-stone-300 bg-stone-200 px-2 py-1" />
        <Start className="rounded-xl bg-stone-700 px-3 py-1 text-stone-300 sm:px-4" />
        <SummaryDialog className="grid gap-y-2 px-4 py-5 leading-[1.35] text-stone-600 sm:max-w-md">
          <h2 className="font-semibold">Remittance Advice Summary</h2>
          <p>Report reference: {rem.tag}</p>
          <p>
            {rem.merchant.name} has {RM(rem.amount)} of donations to be remitted to the Trustees for
            auditing. All the acknowledgement reports between{' '}
            <DateText date={rem.acknowledgementStart} /> and{' '}
            <DateText date={rem.acknowledgementEnd} /> are listed
          </p>
          <h3 className="font-semibold">Status</h3>
          {rem.status === RemittanceStatus.ISSUED && (
            <p>
              All donations acknowledged between{' '}
              <DateText date={rem.acknowledgements[0].campaigns[0].dates[0][0].createdAt} /> and{' '}
              <DateText date={rem.createdAt} /> by {rem.merchant.name} have been summed up and
              documented
            </p>
          )}
          {rem.status === RemittanceStatus.NOTIFIED && (
            <p>
              {rem.merchant.name} has been informed about the expected remittance of total donation
              amount to the trustees
            </p>
          )}
          {rem.status === RemittanceStatus.DELAYED && (
            <p>
              {rem.merchant.name} is delayed from remitting the total donation amount to the
              Trustees
            </p>
          )}
          {rem.status === RemittanceStatus.RECEIVED && (
            <p>
              DonAid has verified the total donation amount received by the trustees from{' '}
              {rem.merchant.name}
            </p>
          )}
          {rem.status === RemittanceStatus.ANNOUNCED && (
            <p>
              All trackers following this donation have been informed about the remittance from{' '}
              {rem.merchant.name} to the trustees
            </p>
          )}
        </SummaryDialog>
      </footer>
    </ContextProvider>
  );
}
