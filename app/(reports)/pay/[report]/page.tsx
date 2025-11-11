import Forward from '@/components/graphics/forward';
import DonationDialogTrigger from '@/components/reports/donation-dialog-trigger';
import HighlightableRow from '@/components/reports/highlightable-row';
import Footer from '@/components/reports/pay/footer';
import CharityGuide from '@/components/reports/pay/guides/charity';
import CampaignGuide from '@/components/reports/pay/guides/campaign';
import DonationGuide from '@/components/reports/pay/guides/donation';
import PartnerGuide from '@/components/reports/pay/guides/partner';
import IssueGuide from '@/components/reports/pay/guides/issue';
import ScheduleGuide from '@/components/reports/pay/guides/schedule';
import ReportGuide from '@/components/reports/pay/guides/report';
import StatusGuide from '@/components/reports/pay/guides/status';
import NumberGuide from '@/components/reports/pay/guides/number';
import TotalGuide from '@/components/reports/pay/guides/total';
import IDGuide from '@/components/reports/pay/guides/id';
import Header from '@/components/reports/pay/header';
import { Popover, PopoverReference, PopoverRoot } from '@/components/reports/popover';
import ScrollToSection from '@/components/reports/scroll-to';
import TimeText from '@/components/reports/time-text';
import { ID, RM } from '@/libraries/utilities';
import { report } from '@/services/settlement';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import Provider from '@/components/donations/provider';
import CurrentDonation from '@/components/reports/current-donation';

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
  const title = 'Donation Delivery List';
  const steps = [
    { key: 'charity', desc: <CharityGuide /> },
    { key: 'campaign', desc: <CampaignGuide /> },
    { key: 'partner', desc: <PartnerGuide /> },
    { key: 'number', desc: <NumberGuide /> },
    { key: 'total', desc: <TotalGuide /> },
    { key: 'id', desc: <IDGuide /> },
    { key: 'issue', desc: <IssueGuide /> },
    { key: 'schedule', desc: <ScheduleGuide /> },
    { key: 'status', desc: <StatusGuide /> },
    { key: 'donation', desc: <DonationGuide /> },
    { key: 'report', desc: <ReportGuide /> },
  ];
  const totalSteps = 10;
  return (
    <Suspense>
      <Provider>
        {don.length > 0 && don !== 'undefined' && <ScrollToSection />}
        <Header pay={pay} title={title} steps={steps} totalSteps={totalSteps} />
        <main className="mb-auto grow">
          {Object.keys(pay.donations).map((partner, partnerIndex) => (
            <section key={partner}>
              <header className="flex justify-between md:pt-3">
                <h2 className="xs:pb-6 grid gap-y-1 px-4 text-xs leading-none text-stone-400 md:ps-9 md:pe-0">
                  {partnerIndex === 0 ? (
                    <PopoverRoot step="campaign">
                      <PopoverReference
                        tag="span"
                        className="xs:text-2xl block max-w-max text-xl leading-none text-balance text-stone-600"
                      >
                        {pay.donations[partner].campaignName}
                      </PopoverReference>
                      <Popover currentStep="campaign" steps={steps} totalSteps={totalSteps} />
                    </PopoverRoot>
                  ) : (
                    <span className="xs:text-2xl block max-w-max text-xl leading-none text-balance text-stone-600">
                      {pay.donations[partner].campaignName}
                    </span>
                  )}
                </h2>
                <div className="flex flex-row-reverse items-start gap-x-1.5 px-4 md:flex-row md:ps-0 md:pe-9">
                  <div className="xs:text-end grid justify-items-start gap-y-1 pt-1.5 md:justify-items-end">
                    {pay.donations[partner].partnerName}
                    <span className="text-xs text-stone-400">
                      {ID(pay.donations[partner].partnerId)}
                      {partnerIndex === 0 ? (
                        <PopoverRoot step="partner">
                          <PopoverReference
                            tag="span"
                            className="rounded-full border border-stone-300 px-1.5 py-0.5 text-start text-stone-500 uppercase"
                          >
                            Partner
                          </PopoverReference>
                          <Popover currentStep="partner" steps={steps} totalSteps={totalSteps} />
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
                      src={`/assets/merchants/${pay.donations[partner].partnerSlug}/logo.png`}
                      alt="Partner"
                      width={32}
                      height={32}
                    />
                  </picture>
                </div>
              </header>
              {Object.keys(pay.donations[partner].dates).map((date, dateIndex) => (
                <details key={date} className="group grid grid-rows-[auto_1fr] print:contents" open>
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
                        {pay.donations[partner].dates[date].map((donation, donationIndex) => (
                          <HighlightableRow key={donation.tag} tag={donation.tag}>
                            <td className="py-2 ps-4 align-middle md:ps-9">
                              <time>
                                <TimeText date={donation.timestamp} />
                              </time>
                            </td>
                            {dateIndex === 0 && partnerIndex === 0 && donationIndex === 0 ? (
                              <PopoverRoot step="donation">
                                <PopoverReference
                                  tag="td"
                                  className="relative w-full leading-none text-stone-500"
                                >
                                  <div className="absolute inset-0 inline-flex items-center px-1 py-2 text-[0.75rem] whitespace-nowrap">
                                    <span className="w-0 grow [flex-basis:0] overflow-x-clip overflow-ellipsis">
                                      {donation.tag}
                                    </span>
                                    <DonationDialogTrigger
                                      className="sr-only inline shrink-0 italic print:hidden [tr:hover_&]:not-sr-only"
                                      tag={donation.tag}
                                    >
                                      View status
                                    </DonationDialogTrigger>
                                  </div>
                                  <Popover
                                    currentStep="donation"
                                    steps={steps}
                                    totalSteps={totalSteps}
                                  />
                                </PopoverReference>
                              </PopoverRoot>
                            ) : (
                              <td className="relative w-full leading-none text-stone-500">
                                <div className="absolute inset-0 inline-flex items-center px-1 py-2 text-[0.75rem] whitespace-nowrap">
                                  <span className="w-0 grow [flex-basis:0] overflow-x-clip overflow-ellipsis">
                                    {donation.tag}
                                  </span>
                                  <DonationDialogTrigger
                                    className="sr-only inline shrink-0 italic print:hidden [tr:hover_&]:not-sr-only"
                                    tag={donation.tag}
                                  >
                                    View status
                                  </DonationDialogTrigger>
                                </div>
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
            </section>
          ))}
        </main>
        <Footer pay={pay} />
        <CurrentDonation />
      </Provider>
    </Suspense>
  );
}
