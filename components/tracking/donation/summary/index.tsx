import QR from '@/components/shared/qr';
import { LustriaType } from '@/libraries/google-fonts';
import { getDateTimeLocale } from '@/libraries/temporal';
import type { TrackingDonation } from '@/services/tracking/donation';
import { cn } from '@sglara/cn';
import { ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { displayName, reportLink } from '../utilities';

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

export default function DonationSummary({
  donation,
  amount,
  timezone = donation.tracking[0]?.timezone ?? 'Asia/Kuala_Lumpur',
}: {
  donation: TrackingDonation;
  amount: string;
  timezone?: string;
}) {
  const merchant = displayName(donation.partnership.merchant.name, 'the Partner');
  const merchantSlug = donation.partnership.merchant.slug ?? 'partner';
  const campaign = displayName(donation.partnership.campaign.name, 'Campaign');
  const campaignSlug = donation.partnership.campaign.slug ?? 'books';
  const charity = displayName(donation.partnership.campaign.charity.name, 'the Charity');
  const charitySlug = donation.partnership.campaign.charity.slug ?? 'charity';
  const returnTo = `/donations/${encodeURIComponent(donation.tag)}/summary`;

  const merchantHref = `/merchants/${encodeURIComponent(merchantSlug)}`;
  const campaignHref = `/campaigns/${encodeURIComponent(campaignSlug)}`;
  const charityHref = `/charities/${encodeURIComponent(charitySlug)}`;
  const hero = `/assets/campaigns/${campaignSlug}/hero.jpg`;
  const created = getDateTimeLocale(donation.createdAt, timezone);
  const createdSentence = created.replace(', ', ' at ');
  const dueRemit = getDateTimeLocale(donation.dueRemit, timezone);
  const dueRelease = getDateTimeLocale(donation.dueRelease, timezone);
  const acknowledgementHref = reportLink('/ack', donation.acknowledgement.tag, donation.tag);
  const timelineHref = `/donations/${encodeURIComponent(donation.tag)}#timeline-heading`;
  const notificationHref = `/activate?redirect=${encodeURIComponent(returnTo)}&followTag=${encodeURIComponent(donation.tag)}`;

  return (
    <article className="w-full bg-stone-100 text-stone-500">
      <header className="bg-stone-100 px-5 pt-5 pb-3 sm:flex sm:h-[78px] sm:items-end sm:px-9 sm:pt-9 sm:pb-[18px]">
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
            {donation.tag}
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
          {donation.tag}
        </p>
      </header>

      <section className="flex h-25 items-center gap-3 bg-stone-100 px-5 sm:h-18 sm:gap-6 sm:px-9">
        <p className="min-w-0 grow text-sm leading-[1.35] sm:text-lg sm:tracking-[-0.01em]">
          This tag is for a donation of {amount} made via{' '}
          <InlineLink href={merchantHref}>{merchant}</InlineLink> and supporting{' '}
          <Link href={campaignHref} className="font-medium text-stone-700">
            {campaign}
          </Link>{' '}
          on {createdSentence}
        </p>
        <QR className="size-20 shrink-0" url={timelineHref} />
      </section>

      <section className="h-[321px] bg-stone-100 px-5 py-3 sm:h-[198px] sm:px-9 sm:pt-3 sm:pb-[18px]">
        <div className="grid sm:h-42 sm:grid-cols-[325px_323px]">
          <div className="relative z-10 h-38 sm:h-42">
            <div className="border-brand-500 relative z-10 h-26 rounded-sm border-[0.5px] bg-stone-100 px-3 py-2.5 text-stone-700">
              <div className="flex items-baseline gap-3">
                <p className="min-w-0 grow text-sm leading-[1.35] font-medium tracking-[-0.01em]">
                  {created}
                </p>
                <span className="border-brand-500 text-brand-500 rounded-sm border-[0.5px] bg-brand-50 px-1.5 py-[3px] text-xs leading-[1.05] font-medium">
                  Latest
                </span>
              </div>
              <p className="mt-[5px] text-sm leading-[1.35] tracking-[-0.01em]">
                {merchant} confirmed the donation transaction.
              </p>
              <p className="mt-1.5 text-xs leading-[1.35]">
                <ActionLink href={acknowledgementHref}>
                  View Acknowledgement report
                </ActionLink>
              </p>
            </div>
            <div className="border-brand-500 -mt-3 flex h-15 items-end rounded-sm border-[0.5px] bg-brand-50/75 px-3 pt-5 pb-2 text-xs leading-[1.35] tracking-[-0.01em] text-brand-600">
              <p>
                Would you like to have updates on this donation’s progress or delivery?{' '}
                <ActionLink href={notificationHref}>Notify on WhatsApp</ActionLink>
              </p>
            </div>
          </div>

          <div className="donation-summary-next h-[145px] px-3 py-6 sm:h-42 sm:px-8">
            <p className="text-sm leading-[1.35] tracking-[-0.01em]">
              <strong className="font-semibold text-stone-700">Next</strong> It should appear in{' '}
              {merchant}’s next remittance to the Trustee Clearing account on{' '}
              <strong className="font-semibold">{dueRemit}</strong>. It should reach the{' '}
              {charity} on <strong className="font-semibold">{dueRelease}</strong>.
            </p>
            <p className="mt-0.5 text-sm leading-[1.35]">
              <ActionLink href={timelineHref}>Tracking timeline</ActionLink>
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-stone-300 bg-stone-100 px-5 pt-5 pb-8 sm:flex sm:h-[118px] sm:gap-6 sm:px-9 sm:pt-[18px] sm:pb-9">
        <Link
          href={campaignHref}
          className="relative block h-40 w-full shrink-0 overflow-hidden rounded-sm sm:h-16 sm:w-[143px]"
        >
          <Image
            src={hero}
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
            <Link href={campaignHref} className="inline-flex items-center gap-0.5">
              {campaign} Campaign
              <ChevronRight aria-hidden="true" className="size-2 stroke-[2.5]" />
            </Link>
          </h2>
          <p className="mt-0.5 text-sm leading-[1.35] tracking-[-0.01em]">
            Learn more about the campaign by{' '}
            <InlineLink href={charityHref}>{charity}</InlineLink> and how{' '}
            <InlineLink href={merchantHref}>{merchant}</InlineLink> is supporting it.
          </p>
        </div>
      </footer>
    </article>
  );
}
