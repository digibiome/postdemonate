import GuideTrigger from '@/components/donation/guide-trigger';
import TrackingOverlays from '@/components/donation/tracking-overlays';
import TrackingTimeline from '@/components/donation/tracking-timeline';
import Header from '@/components/shared/header';
import { LustriaType } from '@/libraries/google-fonts';
import { withCurrency } from '@/libraries/money';
import { getDateTimeLocale } from '@/libraries/temporal';
import { ensureSession } from '@/services/account/session/server';
import { readTrackingDonation } from '@/services/tracking/donation';
import { buildDonationTrackingView, type TrackingRole } from '@/services/tracking/presentation';
import { cn } from '@sglara/cn';
import { Handshake, HeartHandshake, Landmark } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';

const roles: { id: TrackingRole; label: string; icon: typeof Handshake }[] = [
  { id: 'partner', label: 'Partner', icon: Handshake },
  { id: 'trustee', label: 'Trustee', icon: Landmark },
  { id: 'charity', label: 'Charity', icon: HeartHandshake },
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
  return (
    <Link href={`/${path}/${slug}`} className="group grid justify-items-center gap-2 text-center">
      <span className="relative grid size-20 place-items-center overflow-hidden rounded-2xl border-4 border-stone-200 bg-white shadow-lg sm:size-24">
        <Image
          src={`/assets/${path}/${slug}/logo.png`}
          alt=""
          fill
          sizes="6rem"
          className="object-contain p-2"
        />
      </span>
      <span>
        <span className="block font-semibold group-hover:underline">{name}</span>
        <span className="mt-1 inline-block rounded-full border border-stone-400 px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide text-stone-500 uppercase">
          {type}
        </span>
      </span>
    </Link>
  );
}

export default async function Page({ params }: { params: Promise<{ tag: string }> }) {
  const tag = decodeURIComponent((await params).tag);
  const { user } = await ensureSession();
  const donation = await readTrackingDonation(tag, user.id);
  if (!donation) notFound();

  const timezone = donation.tracking[0]?.timezone ?? 'Asia/Kuala_Lumpur';
  const view = buildDonationTrackingView(donation, timezone);
  const amount = withCurrency(donation.amount, ['en-MY', donation.currency ?? 'MYR']);
  const merchant = donation.partnership.merchant;
  const campaign = donation.partnership.campaign;
  const charity = campaign.charity;
  const activeRole = roles.findIndex(({ id }) => id === view.status.role);
  const hero = `/assets/campaigns/${campaign.slug ?? 'books'}/hero.jpg`;

  return (
    <>
      <Header suffix="Demo" className="mx-auto w-full max-w-3xl sm:px-6" />
      <main className="mx-auto w-full max-w-3xl grow px-5 pb-16 sm:px-6">
        <nav aria-label="Breadcrumb" className="py-2 text-xs text-stone-500">
          <Link className="hover:underline" href="/donations">
            Donations
          </Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{tag}</span>
        </nav>
        <header className="grid gap-2 py-4 sm:flex sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <h1 className={cn(LustriaType.className, 'text-2xl sm:text-3xl')}>Tracking</h1>
            <GuideTrigger />
          </div>
          <p className="font-semibold text-stone-500">
            {amount}
            <span className="font-mono"> → </span>
            {campaign.name ?? 'Campaign'}
          </p>
        </header>

        <section aria-label="Donation parties" className="relative mb-8">
          <div className="relative aspect-[16/8] max-h-[22rem] overflow-hidden rounded-2xl bg-stone-400 sm:aspect-[16/6]">
            <Image src={hero} alt="" fill sizes="72rem" priority className="object-cover" />
            <div className="absolute inset-0 bg-linear-to-t from-black/35 via-transparent to-black/10" />
          </div>
          <div className="relative z-10 -mt-10 grid grid-cols-2 gap-6 px-4 sm:-mt-12 sm:px-14">
            <Identity
              type="Partner"
              name={merchant.name ?? 'Partner'}
              slug={merchant.slug ?? 'partner'}
            />
            <Identity
              type="Charity"
              name={charity.name ?? 'Charity'}
              slug={charity.slug ?? 'charity'}
            />
          </div>
        </section>

        <div className="mx-auto grid max-w-3xl gap-6">
          <ol
            aria-label="Donation role progress"
            className="mx-auto flex w-full items-center rounded-xl border border-stone-300 bg-stone-100 px-4 py-3 sm:max-w-[22.5rem]"
          >
            {roles.map(({ id, label, icon: Icon }, index) => (
              <li key={id} className="contents">
                <span
                  aria-current={index === activeRole ? 'step' : undefined}
                  className={`flex shrink-0 items-center gap-1.5 text-xs font-semibold ${index === activeRole ? 'text-brand-600' : index < activeRole ? 'text-stone-700' : 'text-stone-400'}`}
                >
                  <Icon className="size-4" />
                  {label}
                </span>
                {index < roles.length - 1 && (
                  <span
                    className={`mx-2 h-px grow border-t border-dashed ${index < activeRole ? 'border-brand-400' : 'border-stone-400'}`}
                    aria-hidden="true"
                  />
                )}
              </li>
            ))}
          </ol>

          <section
            aria-labelledby="current-status"
            className="mx-auto grid w-full gap-4 rounded-2xl border border-stone-300 bg-stone-100 p-5 shadow-sm sm:max-w-[22.5rem]"
          >
            <div>
              <p className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
                Current status
              </p>
              <h2
                id="current-status"
                className={`mt-2 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${view.status.tone === 'warning' ? 'bg-amber-100 text-amber-900' : 'bg-brand-50 text-brand-700'}`}
              >
                {view.status.label}
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone-600">
                {view.status.description}
              </p>
            </div>
            <TrackingOverlays
              anonymous={user.isAnonymous}
              following={donation.tracking.length > 0}
              summary={{
                tag,
                amount,
                campaign: campaign.name ?? 'Campaign',
                charity: charity.name ?? 'Charity',
                charitySlug: charity.slug ?? 'charity',
                hero,
                created: getDateTimeLocale(donation.createdAt, timezone),
                next: view.status.description,
              }}
            />
          </section>

          <section
            aria-labelledby="timeline-heading"
            className="mx-auto w-full py-3 sm:max-w-[22.5rem]"
          >
            <header className="mb-3 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
                  Audit trail
                </p>
                <h2 id="timeline-heading" className={cn(LustriaType.className, 'mt-1 text-xl')}>
                  Timeline
                </h2>
              </div>
              <p className="text-xs text-stone-500">Select a stage to expand</p>
            </header>
            <TrackingTimeline nodes={view.timeline} timezone={timezone} />
          </section>
        </div>
      </main>
    </>
  );
}
