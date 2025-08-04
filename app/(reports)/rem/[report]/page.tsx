import Forward from '@/components/graphics/forward';
import ContextProvider from '@/components/reports/context';
import HighlightableRow from '@/components/reports/highlightable-row';
import { Popover, PopoverReference, PopoverRoot } from '@/components/reports/popover';
import RemFooter from '@/components/reports/rem/footer';
import AcknowledgementGuide from '@/components/reports/rem/guides/acknowledgement';
import CampaignGuide from '@/components/reports/rem/guides/campaign';
import CharityGuide from '@/components/reports/rem/guides/charity';
import PartnerGuide from '@/components/reports/rem/guides/partner';
import PeriodGuide from '@/components/reports/rem/guides/period';
import ReportGuide from '@/components/reports/rem/guides/report';
import StatusGuide from '@/components/reports/rem/guides/status';
import TotalGuide from '@/components/reports/rem/guides/total';
import RemHeader from '@/components/reports/rem/header';
import ScrollToSection from '@/components/reports/scroll-to';
import TimeText from '@/components/reports/time-text';
import { ID, RM } from '@/libraries/utilities';
import { report } from '@/services/remittance';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

export default async function RemittanceAdvice({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag: string }>;
}) {
  // get report details
  const rem = await report(decodeURIComponent((await params).report));
  if (!rem) notFound();
  // check for highlighted ack
  const ack = decodeURIComponent((await searchParams).tag);
  // for guides
  const title = 'Remittance Advice';
  const steps = [
    { key: 'period', desc: <PeriodGuide /> },
    { key: 'status', desc: <StatusGuide /> },
    { key: 'campaign', desc: <CampaignGuide /> },
    { key: 'partner', desc: <PartnerGuide /> },
    { key: 'total', desc: <TotalGuide /> },
    { key: 'charity', desc: <CharityGuide /> },
    { key: 'acknowledgement', desc: <AcknowledgementGuide /> },
    { key: 'report', desc: <ReportGuide /> },
  ];
  const totalSteps = 7;
  return (
    <Suspense>
      <ContextProvider>
        {ack.length > 0 && ack !== 'undefined' && (
          <ScrollToSection text="Scroll to acknowledgement" />
        )}
        <RemHeader title={title} steps={steps} totalSteps={totalSteps} rem={rem} />
        <main className="mb-auto grow">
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
                        <Popover currentStep="campaign" steps={steps} totalSteps={totalSteps} />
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
                            <Popover currentStep="charity" steps={steps} totalSteps={totalSteps} />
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
                        <div className="xs:overflow-visible max-h-full max-w-full overflow-auto print:contents">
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
                                      </time>
                                    </td>
                                    {ackIndex === 0 &&
                                    campaignIndex === 0 &&
                                    dateIndex === 0 &&
                                    acknowledgementIndex === 0 ? (
                                      <PopoverRoot step="acknowledgement">
                                        <PopoverReference
                                          tag="td"
                                          className="w-full py-2 align-middle leading-none text-stone-500"
                                        >
                                          <Link
                                            className="grid w-full grid-flow-col grid-cols-1 items-baseline pe-4 text-start"
                                            href={`/ack/${acknowledgement.tag}`}
                                          >
                                            <span className="absolute inset-0"></span>
                                            <span className="overflow-x-hidden font-mono text-[0.75rem] overflow-ellipsis whitespace-nowrap">
                                              {acknowledgement.tag}
                                            </span>
                                          </Link>
                                          <Popover
                                            currentStep="acknowledgement"
                                            steps={steps}
                                            totalSteps={totalSteps}
                                          />
                                        </PopoverReference>
                                      </PopoverRoot>
                                    ) : (
                                      <td className="w-full py-2 align-middle leading-none text-stone-500">
                                        <Link
                                          className="grid w-full grid-flow-col grid-cols-1 items-baseline pe-4 text-start"
                                          href={`/ack/${acknowledgement.tag}`}
                                        >
                                          <span className="absolute inset-0"></span>
                                          <span className="overflow-x-hidden font-mono text-[0.75rem] overflow-ellipsis whitespace-nowrap">
                                            {acknowledgement.tag}
                                          </span>
                                        </Link>
                                      </td>
                                    )}
                                    <td className="py-2 pe-4 text-end align-middle md:pe-9">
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
        <RemFooter rem={rem} />
      </ContextProvider>
    </Suspense>
  );
}
