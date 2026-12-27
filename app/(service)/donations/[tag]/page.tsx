import DonationStatus from '@/components/tracking/donation/status';
import { trackingRole } from '@/components/tracking/donation/status/functions';
import type { TrackingRole } from '@/components/tracking/donation/status/types';
import DonationTimeline from '@/components/tracking/donation/timeline';
import FollowCard from '@/components/tracking/donation/follow';
import GuideTrigger from '@/components/tracking/donation/guide/trigger';
import TrackingGuide from '@/components/tracking/donation/guide';
import Heart from '@/components/graphics/heart';
import Shake from '@/components/graphics/shake';
import Shield from '@/components/graphics/shield';
import Header from '@/components/shared/header';
import { LustriaType } from '@/libraries/google-fonts';
import { withCurrency } from '@/libraries/money';
import { ensureSession } from '@/services/account/session/server';
import { readTrackingDonation } from '@/services/tracking/donation';
import { readSetting } from '@/system/settings';
import { cn } from '@sglara/cn';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ComponentType } from 'react';

const roles: {
  id: TrackingRole;
  label: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'partner', label: 'Partner', icon: Shake },
  { id: 'trustee', label: 'Trustee', icon: Shield },
  { id: 'charity', label: 'Charity', icon: Heart },
];

function Identity({
  type,
  name,
  slug,
}: {
  type: 'Partner' | 'Charity';
  name: string;
  slug: string;
}) {
  const path = type === 'Partner' ? 'merchants' : 'charities';
  const charity = type === 'Charity';
  const logo =
    slug === 'mcgyver'
      ? '/assets/donation/mcgyver.svg'
      : slug === 'learning'
        ? '/assets/donation/learning-foundation.svg'
        : `/assets/${path}/${slug}/logo.png`;
  return (
    <Link
      href={`/${path}/${slug}`}
      className={cn(
        'group flex min-w-0 flex-col gap-2.5 px-3 sm:px-0',
        charity ? 'items-end text-right' : 'items-start text-left',
      )}
    >
      <span className="relative size-12 shrink-0 overflow-hidden rounded-sm bg-white sm:size-14">
        <Image src={logo} alt="" fill sizes="3.5rem" className="object-contain" />
      </span>
      <span className={cn('flex flex-col gap-1', charity ? 'items-end' : 'items-start')}>
        <span className="text-ink block max-w-32 text-base leading-[1.1] font-medium group-hover:underline">
          {name}
        </span>
        <span className="text-ink-soft inline-flex rounded-[2px] border-[0.5px] border-stone-500 px-1 py-0.5 text-[9px] leading-[1.1] font-normal">
          {type}
        </span>
      </span>
    </Link>
  );
}

export default async function Page({ params }: { params: Promise<{ tag: string }> }) {
  const tag = decodeURIComponent((await params).tag);
  const { user, created } = await ensureSession();
  const donation = await readTrackingDonation(tag, user.id);
  if (!donation) notFound();
  const following = donation.tracking.length > 0;

  const timezone = donation.tracking[0]?.timezone ?? 'Asia/Kuala_Lumpur';
  const amount = withCurrency(donation.amount, ['en-MY', donation.currency ?? 'MYR']);
  const merchant = donation.partnership.merchant;
  const campaign = donation.partnership.campaign;
  const charity = campaign.charity;
  const activeRole = roles.findIndex(({ id }) => id === trackingRole(donation.status));
  const hero =
    campaign.slug === 'books'
      ? '/assets/donation/tracking-hero.jpg'
      : `/assets/campaigns/${campaign.slug ?? 'books'}/hero.jpg`;

  return (
    <div className="dark:bg-page min-h-lvh bg-stone-100">
      <Header
        suffix="Demo"
        className="dark:bg-page mx-auto w-full max-w-[758px] rounded-none bg-stone-100 px-5 pt-4 pb-[11px] [&_a]:text-[18px] xl:[&_a]:text-[18px] [&_h2]:bg-transparent"
        menuClassName="gap-1 rounded-lg border-[0.5px] border-line-strong bg-control/50 p-2 text-xs leading-none xl:text-xs"
      />
      <main className="w-full pb-5">
        <section className="w-full pb-3 sm:pb-[27px]">
          <div className="mx-auto flex w-full max-w-[832px] flex-col gap-3 px-5 pt-2.5 sm:px-14">
            <nav aria-label="Breadcrumb" className="flex min-w-0 gap-0.5 text-xs leading-none">
              <Link className="text-ink-muted hover:underline" href="/donations">
                Donations
              </Link>
              <span className="text-ink-faint" aria-hidden="true">
                /
              </span>
              <span
                aria-current="page"
                className="text-ink-muted sm:text-ink-faint min-w-0 truncate"
              >
                <span className="sm:hidden">Details</span>
                <span className="hidden sm:inline">{tag}</span>
              </span>
            </nav>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-baseline sm:justify-between">
              <div className="flex items-baseline justify-between gap-2 sm:justify-start sm:gap-3">
                <h1 className={cn(LustriaType.className, 'text-ink text-lg leading-none')}>
                  Tracking
                </h1>
                <GuideTrigger />
              </div>
              <p className="text-ink-soft flex items-center gap-1 text-sm leading-none font-medium">
                {amount}
                <span aria-hidden="true">→</span>
                {campaign.name ?? 'Campaign'}
              </p>
            </div>

            <div className="dark:bg-panel relative aspect-[8/3] w-full overflow-hidden rounded-sm bg-stone-400">
              <Image src={hero} alt="" fill sizes="45rem" priority className="object-cover" />
            </div>
          </div>

          <div className="mx-auto -mt-6 grid w-full max-w-[344px] grid-cols-2 items-start px-3 sm:-mt-10 sm:max-w-[720px] sm:grid-cols-[minmax(0,1fr)_360px_minmax(0,1fr)] sm:px-6">
            <div className="col-start-1 row-start-1">
              <Identity
                type="Partner"
                name={merchant.name ?? 'Partner'}
                slug={merchant.slug ?? 'partner'}
              />
            </div>

            <div className="relative z-10 col-span-2 row-start-2 mt-[19px] flex min-w-0 flex-col gap-2 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:mt-0 sm:pt-5">
              <ol
                aria-label="Donation role progress"
                className="border-line bg-field flex w-full items-center gap-2 overflow-hidden rounded border-[0.5px] px-3 py-[7px]"
              >
                {roles.map(({ id, label, icon: Icon }, index) => (
                  <li key={id} className="contents">
                    <span
                      aria-current={index === activeRole ? 'step' : undefined}
                      className={cn(
                        'flex shrink-0 items-center gap-1.5 text-xs leading-none font-medium',
                        index === activeRole
                          ? 'text-brand'
                          : index < activeRole
                            ? 'text-brand-900 dark:text-brand-200'
                            : 'text-ink-faint',
                      )}
                    >
                      <Icon className="size-[18px]" strokeWidth={1} />
                      {label}
                    </span>
                    {index < roles.length - 1 && (
                      <span
                        className={cn(
                          'h-px min-w-3 grow border-t-[0.5px] border-dashed',
                          index < activeRole ? 'border-brand' : 'border-line-strong',
                        )}
                        aria-hidden="true"
                      />
                    )}
                  </li>
                ))}
              </ol>

              <FollowCard
                key={user.id}
                tag={tag}
                following={following}
                anonymous={Boolean(user.isAnonymous)}
                firstVisit={created}
                vapidPublicKey={readSetting('VAPID_PUBLIC_KEY')}
              >
                <DonationStatus donation={donation} timezone={timezone} />
              </FollowCard>
            </div>

            <div className="col-start-2 row-start-1 sm:col-start-3">
              <Identity
                type="Charity"
                name={charity.name ?? 'Charity'}
                slug={charity.slug ?? 'charity'}
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="timeline-heading" className="w-full px-5 py-3">
          <h2
            id="timeline-heading"
            className="text-ink-soft px-3.5 text-base leading-none font-semibold tracking-[-0.01em] sm:text-center"
          >
            Timeline
          </h2>
          <div className="mt-[7px]">
            <DonationTimeline donation={donation} timezone={timezone} />
          </div>
        </section>
      </main>
      <TrackingGuide />
    </div>
  );
}
