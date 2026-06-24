'use client';

import FollowControls from '@/components/donation/follow-controls';
import ResponsiveOverlay from '@/components/shared/responsive-overlay';
import QR from '@/components/shared/qr';
import { Clock3, FileCheck2, HandHeart, Landmark, Route } from 'lucide-react';
import Image from 'next/image';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

export type DonationSummary = {
  tag: string;
  amount: string;
  campaign: string;
  charity: string;
  charitySlug: string;
  hero: string;
  created: string;
  next: string;
};

export default function TrackingOverlays({
  summary,
  anonymous,
  following,
}: {
  summary: DonationSummary;
  anonymous: boolean;
  following: boolean;
}) {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [summaryOpen, setSummaryOpen] = useState(!params.has('details'));
  const [guideOpen, setGuideOpen] = useState(false);
  const confirmed = params.get('followed') === 'true';

  useEffect(() => {
    if (!confirmed) return;
    const timer = window.setTimeout(
      () => router.replace(`${pathname}?details=true`, { scroll: false }),
      6000,
    );
    return () => window.clearTimeout(timer);
  }, [confirmed, pathname, router]);

  useEffect(() => {
    const openGuide = () => setGuideOpen(true);
    window.addEventListener('open-tracking-guide', openGuide);
    return () => window.removeEventListener('open-tracking-guide', openGuide);
  }, []);

  function setSummary(open: boolean) {
    setSummaryOpen(open);
    if (!open && !params.has('details'))
      router.replace(`${pathname}?details=true`, { scroll: false });
  }

  return (
    <>
      <div className="grid gap-3">
        <FollowControls
          tag={summary.tag}
          anonymous={anonymous}
          initialFollowing={following}
          confirmed={confirmed}
          onSummary={() => setSummaryOpen(true)}
        />
      </div>

      <ResponsiveOverlay
        open={summaryOpen}
        onOpenChange={setSummary}
        title="Donation Summary"
        description={`${summary.amount} / ${summary.tag}`}
        snapPoints={[0.5, 1]}
        className="sm:max-h-[42rem]"
      >
        <div className="grid gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_11rem] sm:p-7">
          <div className="grid gap-5">
            <div className="relative aspect-[16/8] overflow-hidden rounded-xl">
              <Image src={summary.hero} alt="" fill sizes="36rem" className="object-cover" />
              <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-transparent" />
              <p className="absolute inset-x-4 bottom-4 text-lg font-semibold text-white">
                {summary.campaign}
              </p>
            </div>
            <div>
              <p className="font-mono text-sm font-semibold">
                {summary.amount} / {summary.tag}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                {summary.amount} is donated to {summary.charity} for {summary.campaign}
              </p>
            </div>
            <dl className="grid gap-3 text-sm">
              <div className="flex gap-3">
                <Clock3 className="text-brand-500 size-5 shrink-0" />
                <div>
                  <dt className="text-xs text-stone-500">Donation made</dt>
                  <dd className="font-medium">{summary.created}</dd>
                </div>
              </div>
              <div className="flex gap-3">
                <Route className="text-brand-500 size-5 shrink-0" />
                <div>
                  <dt className="text-xs text-stone-500">Next milestone</dt>
                  <dd className="font-medium">{summary.next}</dd>
                </div>
              </div>
            </dl>
          </div>
          <div className="grid content-start justify-items-center gap-3 rounded-xl bg-white p-4 text-center">
            <QR
              className="size-32"
              url={typeof window === 'undefined' ? pathname : window.location.origin + pathname}
            />
            <p className="text-xs leading-relaxed text-stone-500">
              Scan to reopen this donation’s tracking page.
            </p>
          </div>
        </div>
      </ResponsiveOverlay>

      <ResponsiveOverlay
        open={guideOpen}
        onOpenChange={setGuideOpen}
        title="Tracking Guide"
        description="How to read this donation journey"
        className="sm:max-h-[40rem]"
      >
        <div className="grid gap-5 p-5 sm:p-7">
          {[
            [
              HandHeart,
              'Roles',
              'Partner acknowledges and remits the donation, Trustee receives and schedules it, and Charity receives the released funds.',
            ],
            [
              Landmark,
              'Statuses',
              'The status card shows who currently owns the next action. Notified means a partner remittance or trustee delivery is delayed.',
            ],
            [
              Route,
              'Timeline',
              'Open any DON, DLY, REM, or DLV row to review that stage. Past and future stages stay collapsed by default.',
            ],
            [
              FileCheck2,
              'Reports',
              'Linked reports are the audit trail for acknowledgement, remittance, reminders, payment advice, schedules, and reconciliation.',
            ],
          ].map(([Icon, title, copy]) => {
            const GuideIcon = Icon as typeof HandHeart;
            return (
              <section key={String(title)} className="grid grid-cols-[2.5rem_1fr] gap-3">
                <span className="bg-brand-50 text-brand-600 grid size-10 place-items-center rounded-full">
                  <GuideIcon className="size-5" />
                </span>
                <div>
                  <h3 className="font-semibold">{String(title)}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-stone-600">{String(copy)}</p>
                </div>
              </section>
            );
          })}
        </div>
      </ResponsiveOverlay>
    </>
  );
}
