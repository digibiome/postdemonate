import Provider from '@/components/donations/provider';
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
import CurrentDonation from '@/components/reports/current-donation';
import DonationDialogTrigger from '@/components/reports/donation-dialog-trigger';
import HighlightableRow from '@/components/reports/highlightable-row';
import { Popover, PopoverReference, PopoverRoot } from '@/components/reports/popover';
import ScrollToSection from '@/components/reports/ack/scroll-to';
import TimeText from '@/components/reports/time-text';
import { RM } from '@/libraries/utilities';
import { report } from '@/services/acknowledgment';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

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
const totalSteps = steps.length - 1;

export default async function AcknowledgementReport({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // get params and searchParams
  const acknowledgementTag = decodeURIComponent((await params).report);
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
  const ack = await report({
    acknowledgementTag,
    donationTag,
    page: pageQueried ? currentPage : undefined,
  });
  if (ack === null) notFound();
  if (pageQueried === false && donationTag.length > 0) currentPage = ack.donationPageNumber;
  const lastPage = Math.ceil(ack.count / 30);
  return (
    <Suspense>
      <Provider>
        <ScrollToSection
          currentPage={currentPage}
          highlightedPage={ack.donationPageNumber}
          highlightQueried={highlightQueried}
          tag={donationTag}
        />
        <Header ack={ack} title={title} steps={steps} totalSteps={totalSteps} />
        <main className="mb-auto grow">
          <table className="w-full">
            <thead>
              <tr className="border-y-[0.5px] border-y-stone-300 bg-stone-100/50">
                <th className="py-2 ps-4 md:ps-9">Time</th>
                <th className="py-2">Donation</th>
                <th className="py-2 pe-4 text-end md:pe-9">Amount</th>
              </tr>
            </thead>
            <tbody>
              {ack.donations.map((donation, donationIndex) => (
                <HighlightableRow key={donation.tag} tag={donation.tag}>
                  <td className="py-2 ps-4 align-middle md:ps-9">
                    <time>
                      <TimeText date={donation.timestamp} />
                    </time>
                  </td>
                  {donationIndex === 0 ? (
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
                  <td className="py-2 pe-4 text-end align-middle md:pe-9">{RM(donation.amount)}</td>
                </HighlightableRow>
              ))}
            </tbody>
          </table>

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
          <CurrentDonation />
        </main>
        <Footer ack={ack} />
      </Provider>
    </Suspense>
  );
}
