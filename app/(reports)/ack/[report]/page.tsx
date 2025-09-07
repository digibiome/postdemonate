import Forward from '@/components/graphics/forward';
import Footer from '@/components/reports/ack/footer';
import CampaignGuide from '@/components/reports/ack/guides/campaign';
import CharityGuide from '@/components/reports/ack/guides/charity';
import DonationGuide from '@/components/reports/ack/guides/donation';
import IDGuide from '@/components/reports/ack/guides/id';
import PartnerGuide from '@/components/reports/ack/guides/partner';
import PeriodGuide from '@/components/reports/ack/guides/period';
import ReportGuide from '@/components/reports/ack/guides/report';
import StatusGuide from '@/components/reports/ack/guides/status';
import TotalGuide from '@/components/reports/ack/guides/total';
import Header from '@/components/reports/ack/header';
import ContextProvider from '@/components/reports/context';
import ProgressStatusButton from '@/components/reports/donation-status-button';
import ProgressStatusDialog from '@/components/reports/donation-status-dialog';
import HighlightableRow from '@/components/reports/highlightable-row';
import { Popover, PopoverReference, PopoverRoot } from '@/components/reports/popover';
import ScrollToSection from '@/components/reports/scroll-to';
import TimeText from '@/components/reports/time-text';
import { RM } from '@/libraries/utilities';
import { report } from '@/services/acknowledgment';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

export default async function AcknowledgementReport({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag: string }>;
}) {
  // get report details
  const ack = await report(decodeURIComponent((await params).report));
  if (!ack) notFound();
  // check for highlighted donation
  const don = decodeURIComponent((await searchParams).tag);
  // for guides
  const title = 'Acknowledgement Report';
  const steps = [
    { key: 'partner', desc: <PartnerGuide /> },
    { key: 'total', desc: <TotalGuide /> },
    { key: 'campaign', desc: <CampaignGuide /> },
    { key: 'charity', desc: <CharityGuide /> },
    { key: 'id', desc: <IDGuide /> },
    { key: 'period', desc: <PeriodGuide /> },
    { key: 'status', desc: <StatusGuide /> },
    { key: 'donation', desc: <DonationGuide /> },
    { key: 'report', desc: <ReportGuide /> },
  ];
  const totalSteps = 8;
  return (
    <Suspense>
      <ContextProvider>
        {don.length > 0 && don !== 'undefined' && <ScrollToSection />}
        <Header ack={ack} title={title} steps={steps} totalSteps={totalSteps} />
        <main className="mb-auto grow">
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
                    {ack.donations[date].map((donation, donationIndex) => (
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
                              className="relative w-full py-2 align-middle leading-none text-stone-500"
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
          <ProgressStatusDialog />
        </main>
        <Footer ack={ack} />
      </ContextProvider>
    </Suspense>
  );
}
