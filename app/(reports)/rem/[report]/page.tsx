import Forward from '@/components/graphics/forward';
import HighlightableRow from '@/components/reports/highlightable-row';
import { Popover, PopoverReference, PopoverRoot } from '@/components/reports/popover';
import Footer from '@/components/reports/rem/footer';
import AcknowledgementGuide from '@/components/reports/rem/guides/acknowledgement';
import CampaignGuide from '@/components/reports/rem/guides/campaign';
import CharityGuide from '@/components/reports/rem/guides/charity';
import PartnerGuide from '@/components/reports/rem/guides/partner';
import PeriodGuide from '@/components/reports/rem/guides/period';
import ReportGuide from '@/components/reports/rem/guides/report';
import IDGuide from '@/components/reports/rem/guides/id';
import StatusGuide from '@/components/reports/rem/guides/status';
import TotalGuide from '@/components/reports/rem/guides/total';
import Header from '@/components/reports/rem/header';
import ScrollToSection from '@/components/reports/rem/scroll-to';
import TimeText from '@/components/reports/time-text';
import { ID, RM } from '@/libraries/utilities';
import { report } from '@/services/remittance';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

// for guides
const title = 'Remittance Request';
const steps = [
  { key: 'partner', desc: <PartnerGuide /> },
  { key: 'total', desc: <TotalGuide /> },
  { key: 'campaign', desc: <CampaignGuide /> },
  { key: 'charity', desc: <CharityGuide /> },
  { key: 'id', desc: <IDGuide /> },
  { key: 'period', desc: <PeriodGuide /> },
  { key: 'status', desc: <StatusGuide /> },
  { key: 'acknowledgement', desc: <AcknowledgementGuide /> },
  { key: 'report', desc: <ReportGuide /> },
];
const totalSteps = steps.length - 1;

export default async function RemittanceAdvice({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // get params and searchParams
  const remittanceTag = decodeURIComponent((await params).report);
  const { tag, page } = await searchParams;
  // get report details
  let acknowledgementTag = '',
    currentPage = 1,
    pageQueried = false,
    highlightQueried = false;
  if (typeof page === 'string' && page.length > 0) {
    currentPage = Number(decodeURIComponent(page));
    pageQueried = true;
  }
  if (typeof tag === 'string' && tag.length > 0) {
    acknowledgementTag = decodeURIComponent(tag);
    highlightQueried = true;
  }
  const rem = await report({
    remittanceTag,
    acknowledgementTag,
    page: pageQueried ? currentPage : undefined,
  });
  if (rem === null) notFound();
  if (pageQueried === false && acknowledgementTag.length > 0)
    currentPage = rem.acknowledgementPageNumber;
  const lastPage = Math.ceil(rem.acknowledgementCount / 30);
  return (
    <Suspense>
      <ScrollToSection
        currentPage={currentPage}
        highlightedPage={rem.acknowledgementPageNumber}
        highlightQueried={highlightQueried}
        tag={acknowledgementTag}
      />
      <Header title={title} steps={steps} totalSteps={totalSteps} rem={rem} />
      <main className="mb-auto grow">
        {rem.partnerships.map(({ campaign, acknowledgements }, partnershipIndex) => (
          <section key={partnershipIndex}>
            <header className="flex justify-between">
              <h2 className="xs:pb-6 grid gap-y-1 px-4 text-xs leading-none text-stone-400 md:ps-9 md:pe-0">
                Campaign
                {partnershipIndex === 0 ? (
                  <PopoverRoot step="campaign">
                    <PopoverReference
                      tag="span"
                      className="xs:text-2xl block max-w-max text-xl leading-none text-balance text-stone-600"
                    >
                      {campaign.name}
                    </PopoverReference>
                    <Popover currentStep="campaign" steps={steps} totalSteps={totalSteps} />
                  </PopoverRoot>
                ) : (
                  <span className="xs:text-2xl block max-w-max text-xl leading-none text-balance text-stone-600">
                    {campaign.name}
                  </span>
                )}
              </h2>
              <div className="flex flex-row-reverse items-start gap-x-1.5 px-4 pt-3 md:flex-row md:ps-0 md:pe-9">
                <div className="xs:text-end grid justify-items-start gap-y-1 pt-1.5 md:justify-items-end">
                  {campaign.charity.name}
                  <span className="text-xs text-stone-400">
                    {ID(campaign.charity.id)}
                    {partnershipIndex === 0 && (
                      <PopoverRoot step="charity">
                        <PopoverReference
                          tag="span"
                          className="rounded-full border border-stone-300 px-1.5 py-0.5 text-start text-stone-500 uppercase"
                        >
                          Charity
                        </PopoverReference>
                        <Popover currentStep="charity" steps={steps} totalSteps={totalSteps} />
                      </PopoverRoot>
                    )}
                  </span>
                </div>
                <picture className="grid shrink-0">
                  <Image
                    className="rounded-xl border border-stone-300 bg-white p-1"
                    src={`/assets/charities/${campaign.charity.slug}/logo.png`}
                    alt="Charity"
                    width={32}
                    height={32}
                  />
                </picture>
              </div>
            </header>
            <table className="w-full">
              <thead>
                <tr className="border-b-[0.5px] border-b-stone-300 bg-stone-100/50">
                  <th className="py-2 ps-4 sm:ps-9">Time</th>
                  <th className="py-2">Acknowledgement Report</th>
                  <th className="py-2 pe-4 text-end sm:pe-9">Amount</th>
                </tr>
              </thead>
              <tbody>
                {acknowledgements.map((acknowledgement, acknowledgementIndex) => (
                  <HighlightableRow key={acknowledgement.tag} tag={acknowledgement.tag}>
                    <td className="py-2 ps-4 align-middle sm:ps-9">
                      <time className="flex flex-wrap items-baseline gap-x-2 text-sm">
                        <TimeText date={acknowledgement.createdAt} />
                      </time>
                    </td>
                    {partnershipIndex === 0 && acknowledgementIndex === 0 ? (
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
                ))}
              </tbody>
            </table>
          </section>
        ))}
        <nav className="grid grid-cols-[1fr_auto_1fr] py-3 text-sm text-stone-500">
          {currentPage > 1 && (
            <Link
              className="col-[1] justify-self-start px-4 py-1"
              href={{
                query: {
                  tag: acknowledgementTag.length > 0 ? acknowledgementTag : undefined,
                  page: currentPage - 1,
                },
              }}
            >
              Previous page
            </Link>
          )}
          <p className="col-[2] justify-self-center-safe p-1">
            {currentPage}/{lastPage}
          </p>
          {currentPage < lastPage && (
            <Link
              className="col-[3] justify-self-end px-4 py-1"
              href={{
                query: {
                  tag: acknowledgementTag.length > 0 ? acknowledgementTag : undefined,
                  page: currentPage + 1,
                },
              }}
            >
              Next page
            </Link>
          )}
        </nav>
      </main>
      <Footer rem={rem} />
    </Suspense>
  );
}
