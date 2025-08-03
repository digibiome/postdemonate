import Forward from '@/components/graphics/forward';
import ContextProvider from '@/components/reports/context';
import ProgressStatusButton from '@/components/reports/donation-status-button';
import ProgressStatusDialog from '@/components/reports/donation-status-dialog';
import HighlightableRow from '@/components/reports/highlightable-row';
import PayFooter from '@/components/reports/pay/footer';
import ListGuide from '@/components/reports/pay/guides/list';
import CharityGuide from '@/components/reports/pay/guides/charity';
import DonationGuide from '@/components/reports/pay/guides/donation';
import PartnerGuide from '@/components/reports/pay/guides/partner';
import PeriodGuide from '@/components/reports/pay/guides/period';
import ReportGuide from '@/components/reports/pay/guides/report';
import StatusGuide from '@/components/reports/pay/guides/status';
import TotalGuide from '@/components/reports/pay/guides/total';
import PayHeader from '@/components/reports/pay/header';
import { Popover, PopoverReference, PopoverRoot } from '@/components/reports/popover';
import ScrollToSection from '@/components/reports/scroll-to';
import TimeText from '@/components/reports/time-text';
import { ID, RM } from '@/libraries/utilities';
import { report } from '@/services/settlement';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

export default async function PaymentAdvice({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag: string }>;
}) {
  // get report details
  const pay = await report(decodeURIComponent((await params).report));
  if (!pay) notFound();
  // check for highlighted donation
  const don = decodeURIComponent((await searchParams).tag);
  // for guides
  const title = 'Payment Advice';
  const steps = [
    { key: 'period', desc: <PeriodGuide /> },
    { key: 'status', desc: <StatusGuide /> },
    { key: 'list', desc: <ListGuide /> },
    { key: 'charity', desc: <CharityGuide /> },
    { key: 'total', desc: <TotalGuide /> },
    { key: 'partner', desc: <PartnerGuide /> },
    { key: 'donation', desc: <DonationGuide /> },
    { key: 'report', desc: <ReportGuide /> },
  ];
  const totalSteps = 7;
  return (
    <Suspense>
      <ContextProvider>
        {don.length > 0 && don !== 'undefined' && <ScrollToSection />}
        <PayHeader pay={pay} title={title} steps={steps} totalSteps={totalSteps} />
        <main className="grow">
          {Object.keys(pay.donations).map((don, donIndex) => (
            <section key={don}>
              {Object.keys(pay.donations[don]).map((partner, partnerIndex) => (
                <div key={partner}>
                  <header className="flex justify-between">
                    <h2 className="xs:pb-6 grid gap-y-1 px-4 text-xs leading-none text-stone-400 md:ps-9 md:pe-0">
                      <PopoverRoot step="list">
                        <PopoverReference
                          tag="span"
                          className="xs:text-2xl block max-w-max text-xl leading-none text-balance text-stone-600"
                        >
                          Donation list
                        </PopoverReference>
                        <Popover currentStep="list" steps={steps} totalSteps={totalSteps} />
                      </PopoverRoot>
                    </h2>
                    <div className="flex flex-row-reverse items-start gap-x-1.5 px-4 pt-3 md:flex-row md:ps-0 md:pe-9">
                      <div className="xs:text-end grid justify-items-start gap-y-1 pt-1.5 md:justify-items-end">
                        {pay.donations[don].partnerName}
                        <span className="text-xs text-stone-400">
                          {ID(pay.donations[don].partnerId)}
                          {donIndex === 0 && partnerIndex === 0 ? (
                            <PopoverRoot step="partner">
                              <PopoverReference
                                tag="span"
                                className="rounded-full border border-stone-300 px-1.5 py-0.5 text-start text-stone-500 uppercase"
                              >
                                Partner
                              </PopoverReference>
                              <Popover
                                currentStep="partner"
                                steps={steps}
                                totalSteps={totalSteps}
                              />
                            </PopoverRoot>
                          ) : (
                            <span className="rounded-full border border-stone-300 px-1.5 py-0.5 text-start text-stone-500 uppercase">
                              Partner
                            </span>
                          )}
                        </span>
                      </div>
                      <picture className="grid shrink-0">
                        <Image
                          className="rounded-xl border border-stone-300 bg-white p-1"
                          src={`/assets/merchants/${pay.donations[don].partnerSlug}/logo.png`}
                          alt="Partner"
                          width={32}
                          height={32}
                        />
                      </picture>
                    </div>
                  </header>
                  {Object.keys(pay.donations[don].dates).map((date, dateIndex) => (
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
                      <div className="xs:overflow-visible max-h-full max-w-full overflow-auto print:contents">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b-[0.5px] border-b-stone-300 bg-stone-100/50">
                              <th className="py-2 ps-4 sm:ps-9">Time</th>
                              <th className="py-2">Donations</th>
                              <th className="py-2 pe-4 text-end sm:pe-9">Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pay.donations[don].dates[date].map((donation, donationIndex) => (
                              <HighlightableRow key={donation.tag} tag={donation.tag}>
                                <td className="py-2 ps-4 align-middle md:ps-9">
                                  <time>
                                    <TimeText date={donation.timestamp} />
                                  </time>
                                </td>
                                {donIndex === 0 &&
                                dateIndex === 0 &&
                                partnerIndex === 0 &&
                                donationIndex === 0 ? (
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
                                      <Popover
                                        currentStep="donation"
                                        steps={steps}
                                        totalSteps={totalSteps}
                                      />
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
                </div>
              ))}
            </section>
          ))}
          <ProgressStatusDialog />
        </main>
        <PayFooter pay={pay} />
      </ContextProvider>
    </Suspense>
  );
}
