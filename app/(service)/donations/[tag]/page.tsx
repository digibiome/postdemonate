import { buildDonationTrackingView, type TrackingRole } from '@/components/donation';
import FollowControls from '@/components/donation/follow-controls';
import GuideTrigger from '@/components/donation/guide-trigger';
import TrackingGuide from '@/components/donation/tracking-guide';
import TrackingTimeline from '@/components/donation/tracking-timeline';
import Heart from '@/components/graphics/heart';
import Shake from '@/components/graphics/shake';
import Shield from '@/components/graphics/shield';
import Header from '@/components/shared/header';
import { LustriaType } from '@/libraries/google-fonts';
import { withCurrency } from '@/libraries/money';
import { ensureSession } from '@/services/account/session/server';
import { whatsappNotificationsEnabled } from '@/services/account/tracker-profile';
import { readTrackingDonation } from '@/services/tracking/donation';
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
        <span className="block max-w-32 text-base leading-[1.1] font-medium text-stone-700 group-hover:underline">
          {name}
        </span>
        <span className="inline-flex rounded-[2px] border-[0.5px] border-stone-500 px-1 py-0.5 text-[9px] leading-[1.1] font-normal text-stone-600">
          {type}
        </span>
      </span>
    </Link>
  );
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ tag: string }>;
  searchParams: Promise<{ followed?: string | string[] }>;
}) {
  const tag = decodeURIComponent((await params).tag);
  const query = await searchParams;
  const { user } = await ensureSession();
  const donation = await readTrackingDonation(tag, user.id);
  if (!donation) notFound();
  const notificationsEnabled = user.isAnonymous
    ? false
    : await whatsappNotificationsEnabled(user.id, donation.partnership.serviceId);

  const timezone = donation.tracking[0]?.timezone ?? 'Asia/Kuala_Lumpur';
  const view = buildDonationTrackingView(donation, timezone);
  const amount = withCurrency(donation.amount, ['en-MY', donation.currency ?? 'MYR']);
  const merchant = donation.partnership.merchant;
  const campaign = donation.partnership.campaign;
  const charity = campaign.charity;
  const activeRole = roles.findIndex(({ id }) => id === view.status.role);
  const hero =
    campaign.slug === 'books'
      ? '/assets/donation/tracking-hero.jpg'
      : `/assets/campaigns/${campaign.slug ?? 'books'}/hero.jpg`;
  const followed = (Array.isArray(query.followed) ? query.followed[0] : query.followed) === 'true';
  const activationHref = `/activate?redirect=${encodeURIComponent(`/donations/${tag}`)}&followTag=${encodeURIComponent(tag)}`;

  return (
    <div className="min-h-lvh bg-[#eeeded]">
      <Header
        suffix="Demo"
        className="mx-auto w-full max-w-[758px] rounded-none bg-[#eeeded] px-5 pt-4 pb-[11px] [&_a]:text-[18px] xl:[&_a]:text-[18px] [&_h2]:bg-transparent"
        menuClassName="gap-1 rounded-lg border-[0.5px] border-stone-400 bg-white/50 p-2 text-xs leading-none xl:text-xs"
      />
      <main className="w-full pb-5">
        <section className="w-full pb-3 sm:pb-[27px]">
          <div className="mx-auto flex w-full max-w-[832px] flex-col gap-3 px-5 pt-2.5 sm:px-14">
            <nav aria-label="Breadcrumb" className="flex min-w-0 gap-0.5 text-xs leading-none">
              <Link className="text-stone-500 hover:underline" href="/donations">
                Donations
              </Link>
              <span className="text-stone-400" aria-hidden="true">
                /
              </span>
              <span
                aria-current="page"
                className="min-w-0 truncate text-stone-500 sm:text-stone-400"
              >
                <span className="sm:hidden">Details</span>
                <span className="hidden sm:inline">{tag}</span>
              </span>
            </nav>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-baseline sm:justify-between">
              <div className="flex items-baseline justify-between gap-2 sm:justify-start sm:gap-3">
                <h1 className={cn(LustriaType.className, 'text-lg leading-none text-stone-700')}>
                  Tracking
                </h1>
                <GuideTrigger />
              </div>
              <p className="flex items-center gap-1 text-sm leading-none font-medium text-stone-600">
                {amount}
                <span aria-hidden="true">→</span>
                {campaign.name ?? 'Campaign'}
              </p>
            </div>

            <div className="relative aspect-[8/3] w-full overflow-hidden rounded-sm bg-stone-400">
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
                className="flex w-full items-center gap-2 overflow-hidden rounded border-[0.5px] border-stone-300 bg-stone-50 px-3 py-[7px]"
              >
                {roles.map(({ id, label, icon: Icon }, index) => (
                  <li key={id} className="contents">
                    <span
                      aria-current={index === activeRole ? 'step' : undefined}
                      className={cn(
                        'flex shrink-0 items-center gap-1.5 text-xs leading-none font-medium',
                        index === activeRole
                          ? 'text-brand-500'
                          : index < activeRole
                            ? 'text-[#000066]'
                            : 'text-stone-400',
                      )}
                    >
                      <Icon className="size-[18px]" strokeWidth={1} />
                      {label}
                    </span>
                    {index < roles.length - 1 && (
                      <span
                        className={cn(
                          'h-px min-w-3 grow border-t-[0.5px] border-dashed',
                          index < activeRole ? 'border-[#3222ed]' : 'border-stone-400',
                        )}
                        aria-hidden="true"
                      />
                    )}
                  </li>
                ))}
              </ol>

              <div className="isolate flex w-full flex-col">
                <section
                  aria-labelledby="current-status"
                  className={cn(
                    'relative z-20 flex w-full flex-col gap-3 rounded border-[0.5px] px-3.5 pt-2.5 pb-3.5 sm:pb-2.5',
                    'sm:border-brand-500 border-stone-300 bg-stone-50 sm:bg-stone-100',
                    user.isAnonymous && '-mb-3',
                  )}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex h-[19px] items-baseline justify-between gap-3">
                      <h2
                        id="current-status"
                        className="text-base leading-none font-semibold tracking-[-0.01em] text-stone-600"
                      >
                        Donation status
                      </h2>
                      <span
                        className={cn(
                          'rounded border-[0.5px] px-1.5 py-[3px] text-xs leading-[1.05] font-medium',
                          view.status.tone === 'warning'
                            ? 'border-orange-400 bg-orange-50/50 text-orange-600'
                            : 'border-brand-500 bg-brand-500/5 text-brand-500',
                        )}
                      >
                        {view.status.label}
                      </span>
                    </div>
                    <p className="text-sm leading-[1.35] font-normal tracking-[-0.01em] text-stone-700">
                      {view.status.description}
                    </p>
                  </div>
                  <FollowControls
                    tag={tag}
                    anonymous={user.isAnonymous}
                    initialFollowing={donation.tracking.length > 0}
                    confirmed={followed}
                    notificationsEnabled={notificationsEnabled}
                  />
                </section>
                {user.isAnonymous && (
                  <Link
                    href={activationHref}
                    className="text-brand-700 border-brand-500 relative z-10 rounded-b border-[0.5px] bg-[#e3e1ee] px-3.5 pt-5 pb-2 text-xs leading-[1.2] font-normal"
                  >
                    Get notified on the progress of this donation
                  </Link>
                )}
              </div>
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
            className="px-3.5 text-base leading-none font-semibold tracking-[-0.01em] text-stone-600 sm:text-center"
          >
            Timeline
          </h2>
          <div className="mt-[7px]">
            <TrackingTimeline nodes={view.timeline} timezone={timezone} />
          </div>
        </section>
      </main>
      <TrackingGuide />
    </div>
  );
}
