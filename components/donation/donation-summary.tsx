import QR from '@/components/shared/qr';
import { LustriaType } from '@/libraries/google-fonts';
import type { DonationSummaryView } from './types';
import { cn } from '@sglara/cn';
import { ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

function InlineLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-medium text-stone-700">
      ⛒{children}
    </Link>
  );
}

function ActionLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="text-brand-500 inline-flex items-center gap-0.5 font-medium tracking-[-0.01em]"
    >
      {children}
      <ChevronRight aria-hidden="true" className="size-2 stroke-[2.5]" />
    </Link>
  );
}

export default function DonationSummary({ summary }: { summary: DonationSummaryView }) {
  return (
    <article className="w-full bg-stone-100 text-stone-500">
      <header className="bg-[#eeedec] px-5 pt-5 pb-3 sm:flex sm:h-[78px] sm:items-end sm:px-9 sm:pt-9 sm:pb-[18px]">
        <div className="flex min-w-0 items-start gap-2 sm:w-full sm:items-baseline">
          <h1
            className={cn(
              LustriaType.className,
              'min-w-0 grow pt-2 text-lg leading-none font-normal whitespace-nowrap text-stone-700 sm:shrink-0 sm:grow-0 sm:pt-0 sm:text-2xl',
            )}
          >
            Donation summary
          </h1>
          <p className="hidden min-w-0 truncate text-xs leading-[1.35] tracking-[-0.01em] sm:block">
            {summary.tag}
          </p>
          <button
            type="submit"
            form="donation-summary-dismiss"
            className="ml-auto shrink-0 text-sm leading-none text-stone-500"
          >
            Dismiss
          </button>
        </div>
        <p className="mt-2 truncate text-xs leading-[1.35] tracking-[-0.01em] sm:hidden">
          {summary.tag}
        </p>
      </header>

      <section className="flex h-[100px] items-center gap-3 bg-[#eeedec] px-5 sm:h-[72px] sm:gap-6 sm:px-9">
        <p className="min-w-0 grow text-sm leading-[1.35] sm:text-lg sm:tracking-[-0.01em]">
          This tag is for a donation of {summary.amount} made via{' '}
          <InlineLink href={summary.merchantHref}>{summary.merchant}</InlineLink> and supporting{' '}
          <Link href={summary.campaignHref} className="font-medium text-stone-700">
            {summary.campaign}
          </Link>{' '}
          on {summary.createdSentence}
        </p>
        <QR className="size-20 shrink-0" url={summary.timelineHref} />
      </section>

      <section className="h-[321px] bg-[#eeedec] px-5 py-3 sm:h-[198px] sm:px-9 sm:pt-3 sm:pb-[18px]">
        <div className="grid sm:h-[168px] sm:grid-cols-[325px_323px]">
          <div className="relative z-10 h-[152px] sm:h-[168px]">
            <div className="border-brand-500 relative z-10 h-[104px] rounded-sm border-[0.5px] bg-stone-100 px-3 py-2.5 text-stone-700">
              <div className="flex items-baseline gap-3">
                <p className="min-w-0 grow text-sm leading-[1.35] font-medium tracking-[-0.01em]">
                  {summary.created}
                </p>
                <span className="border-brand-500 text-brand-500 rounded-sm border-[0.5px] bg-[#eae9f5] px-1.5 py-[3px] text-xs leading-[1.05] font-medium">
                  Latest
                </span>
              </div>
              <p className="mt-[5px] text-sm leading-[1.35] tracking-[-0.01em]">
                {summary.merchant} confirmed the donation transaction.
              </p>
              <p className="mt-1.5 text-xs leading-[1.35]">
                <ActionLink href={summary.acknowledgementHref}>
                  View Acknowledgement report
                </ActionLink>
              </p>
            </div>
            <div className="border-brand-500 -mt-3 flex h-[60px] items-end rounded-sm border-[0.5px] bg-[#eae9f5]/75 px-3 pt-5 pb-2 text-xs leading-[1.35] tracking-[-0.01em] text-[#1b0bd2]">
              <p>
                Would you like to have updates on this donation’s progress or delivery?{' '}
                <ActionLink href={summary.notificationHref}>Notify on WhatsApp</ActionLink>
              </p>
            </div>
          </div>

          <div className="donation-summary-next h-[145px] px-3 py-6 sm:h-[168px] sm:px-8">
            <p className="text-sm leading-[1.35] tracking-[-0.01em]">
              <strong className="font-semibold text-stone-700">Next</strong> It should appear in{' '}
              {summary.merchant}’s next remittance to the Trustee Clearing account on{' '}
              <strong className="font-semibold">{summary.dueRemit}</strong>. It should reach the{' '}
              {summary.charity} on <strong className="font-semibold">{summary.dueRelease}</strong>.
            </p>
            <p className="mt-0.5 text-sm leading-[1.35]">
              <ActionLink href={summary.timelineHref}>Tracking timeline</ActionLink>
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-stone-300 bg-[#eeedec] px-5 pt-5 pb-8 sm:flex sm:h-[118px] sm:gap-6 sm:px-9 sm:pt-[18px] sm:pb-9">
        <Link
          href={summary.campaignHref}
          className="relative block h-40 w-full shrink-0 overflow-hidden rounded-sm sm:h-16 sm:w-[143px]"
        >
          <Image
            src={summary.hero}
            alt=""
            fill
            sizes="(min-width: 640px) 143px, 320px"
            className="object-cover"
          />
        </Link>
        <div className="px-3 pt-5 sm:min-w-0 sm:grow sm:px-0 sm:pt-0">
          <h2
            className={cn(
              LustriaType.className,
              'text-base leading-[1.35] text-stone-700 sm:text-lg',
            )}
          >
            <Link href={summary.campaignHref} className="inline-flex items-center gap-0.5">
              {summary.campaign} Campaign
              <ChevronRight aria-hidden="true" className="size-2 stroke-[2.5]" />
            </Link>
          </h2>
          <p className="mt-0.5 text-sm leading-[1.35] tracking-[-0.01em]">
            Learn more about the campaign by{' '}
            <InlineLink href={summary.charityHref}>{summary.charity}</InlineLink> and how{' '}
            <InlineLink href={summary.merchantHref}>{summary.merchant}</InlineLink> is supporting
            it.
          </p>
        </div>
      </footer>
    </article>
  );
}
