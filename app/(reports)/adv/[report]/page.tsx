import Forward from '@/components/graphics/forward';
import DonationDialogTrigger from '@/components/reports/donation-dialog-trigger';
import HighlightableRow from '@/components/reports/highlightable-row';
import Footer from '@/components/reports/adv/footer';
import CharityGuide from '@/components/reports/adv/guides/charity';
import CampaignGuide from '@/components/reports/adv/guides/campaign';
import DonationGuide from '@/components/reports/adv/guides/donation';
import PartnerGuide from '@/components/reports/adv/guides/partner';
import IssueGuide from '@/components/reports/adv/guides/issue';
import ScheduleGuide from '@/components/reports/adv/guides/schedule';
import ReportGuide from '@/components/reports/adv/guides/report';
import StatusGuide from '@/components/reports/adv/guides/status';
import NumberGuide from '@/components/reports/adv/guides/number';
import TotalGuide from '@/components/reports/adv/guides/total';
import IDGuide from '@/components/reports/adv/guides/id';
import Header from '@/components/reports/adv/header';
import { Popover, PopoverReference, PopoverRoot } from '@/components/reports/popover';
import ScrollToSection from '@/components/reports/adv/scroll-to';
import TimeText from '@/components/reports/time-text';
import { ID, RM } from '@/libraries/utilities';
import { report } from '@/services/settlement';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import Provider from '@/components/donations/provider';
import CurrentDonation from '@/components/reports/current-donation';
import Link from 'next/link';

// for guides
const title = 'Settlement Advice';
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
const totalSteps = steps.length - 1;
export default async function SettlementAdvice({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // get params and searchParams
  const settlementTag = decodeURIComponent((await params).report);
  const { tag, page } = await searchParams;
  // get report details
  let donationTag = '',
    currentPage = 1,
    pageQueried = false,
    highlightQueried = false;
  if (typeof page === 'string' && page.length > 0) {
    currentPage = Number(decodeURIComponent(page));
    pageQueried = true;
  }
  if (typeof tag === 'string' && tag.length > 0) {
    donationTag = decodeURIComponent(tag);
    highlightQueried = true;
  }
  const pay = await report({
    settlementTag,
    donationTag,
    page: pageQueried ? currentPage : undefined,
  });
  if (pay === null) notFound();
  if (pageQueried === false && donationTag.length > 0) currentPage = pay.donationPageNumber;
  const lastPage = Math.ceil(pay.count / 30);
  return (
    <Suspense>
      <Provider>
        <ScrollToSection
          currentPage={currentPage}
          highlightedPage={pay.donationPageNumber}
          highlightQueried={highlightQueried}
          tag={donationTag}
        />
        <Header pay={pay} title={title} steps={steps} totalSteps={totalSteps} />
        <main className="mb-auto grow">
          {pay.partnerships.map(({ merchant, campaign, donations }, partnershipIndex) => (
            <section key={partnershipIndex}>
              <header className="flex justify-between md:pt-3">
                <h2 className="xs:pb-6 grid gap-y-1 px-4 text-xs leading-none text-stone-400 md:ps-9 md:pe-0">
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
                <div className="flex flex-row-reverse items-start gap-x-1.5 px-4 md:flex-row md:ps-0 md:pe-9">
                  <div className="xs:text-end grid justify-items-start gap-y-1 pt-1.5 md:justify-items-end">
                    {merchant.name}
                    <span className="text-xs text-stone-400">
                      {ID(merchant.id)}
                      {partnershipIndex === 0 ? (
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
                      src={`/assets/merchants/${merchant.slug}/logo.png`}
                      alt="Partner"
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
                    <th className="py-2">Donations</th>
                    <th className="py-2 pe-4 text-end sm:pe-9">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {donations.map((donation, donationIndex) => (
                    <HighlightableRow key={donation.tag} tag={donation.tag}>
                      <td className="py-2 ps-4 align-middle md:ps-9">
                        <time>
                          <TimeText date={donation.timestamp} />
                        </time>
                      </td>
                      {partnershipIndex === 0 && donationIndex === 0 ? (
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
                            <Popover currentStep="donation" steps={steps} totalSteps={totalSteps} />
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
            </section>
          ))}
          <nav className="grid grid-cols-[1fr_auto_1fr] py-3 text-sm text-stone-500">
            {currentPage > 1 && (
              <Link
                className="col-[1] justify-self-start px-4 py-1"
                href={{
                  query: {
                    tag: donationTag.length > 0 ? donationTag : undefined,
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
                    tag: donationTag.length > 0 ? donationTag : undefined,
                    page: currentPage + 1,
                  },
                }}
              >
                Next page
              </Link>
            )}
          </nav>
        </main>
        <Footer pay={pay} />
        <CurrentDonation />
      </Provider>
    </Suspense>
  );
}
