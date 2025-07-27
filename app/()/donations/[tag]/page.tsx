import { RM, sentenceCase } from '@/libraries/utilities';
import { read } from '@/services/donation';
import Link from 'next/link';
import Follow from '@/components/tracking/follow';
import Forward from '@/components/graphics/forward';
import FollowProvider from '@/components/tracking/provider';
import Shake from '@/components/graphics/shake';
import Shield from '@/components/graphics/shield';
import Heart from '@/components/graphics/heart';
import { DonationStatus } from '@prisma/client';
import clsx from 'clsx';
import DonationStatusPara from '@/components/donations/status';
import DonationList from '@/components/donations/donation';
import RemittanceList from '@/components/donations/remittance';
import DeliveryList from '@/components/donations/delivery';

export default async function Tag({ params }: { params: Promise<{ tag: string }> }) {
  const tag = decodeURIComponent((await params).tag);
  // const url = `${process.env.NEXT_PUBLIC_DEMO_URL}/donations/${tag}`;
  const donation = await read(tag);
  function progress() {
    switch (donation.status) {
      case DonationStatus.REMITTED:
        return 2;
      case DonationStatus.SCHEDULED:
      case DonationStatus.RELEASED:
        return 3;
      default:
        return 1;
    }
  }

  return (
    <FollowProvider>
      <main className="grid grid-rows-[auto_1fr] text-sm sm:grid-cols-2 lg:px-10">
        <header className="grid gap-y-2 px-5 py-2">
          <hgroup className="overflow-hidden text-ellipsis whitespace-nowrap">
            <h1 className="inline ps-2.5 font-semibold">Tracking</h1>{' '}
            <p className="inline font-medium text-stone-500">
              {RM(donation.amount)} <span className="font-mono">→</span>{' '}
              {donation.partnership.campaign.charity.name}
            </p>
          </hgroup>
          <ol
            aria-label="Progress"
            className="border-shine flex items-center gap-1.5 rounded border-[0.5px] border-transparent px-3 py-2 font-medium text-stone-500 opacity-90"
          >
            <li className={clsx(progress() === 1 ? 'text-[#3222ED]' : 'text-stone-700')}>
              <Shake className="inline-block size-4.5 align-middle" /> Partner
            </li>
            <li
              className={clsx(
                'flex-1 border-b border-dashed border-current',
                progress() > 1 && 'text-stone-700',
              )}
              aria-hidden="true"
            ></li>
            <li
              className={clsx(
                progress() === 2 && 'text-[#3222ED]',
                progress() === 3 && 'text-stone-700',
              )}
            >
              <Shield className="inline-block size-4.5 align-middle" /> Trustee
            </li>
            <li
              className={clsx(
                'flex-1 border-b border-dashed border-current',
                progress() > 2 && 'text-stone-700',
              )}
              aria-hidden="true"
            ></li>
            <li className={clsx(progress() === 3 && 'text-[#3222ED]')}>
              <Heart className="inline-block size-4.5 align-middle" /> Charity
            </li>
          </ol>
          <p className="grid grid-cols-[1fr_auto] gap-1 rounded-sm bg-stone-800 px-3 py-2.5 leading-[1.15] text-stone-200">
            Get notified on the progress of this donation
            <Follow
              className="self-center rounded-lg border border-stone-600 bg-stone-900/50 px-3 py-1.5 text-sm leading-none font-medium"
              tag={donation.tag}
            />
          </p>
        </header>
        <div className="flex flex-col">
          <details className="group grid border-t border-t-stone-300 px-5 py-2" id="details">
            <summary className="block">
              <Forward className="me-3 inline-block size-6 rounded-full border border-stone-300 p-1.5 align-middle transition group-open:rotate-90 group-open:border-stone-500" />
              Details
            </summary>
            <div className="mb-3 flex items-stretch gap-2.75">
              <span className="mx-3 w-px bg-gradient-to-b from-stone-500 via-stone-500 to-transparent"></span>
              <div className="pt-1">
                <p className="text-xs leading-[1.15] text-stone-600">{`${RM(donation.amount)} is donated to ${donation.partnership.campaign.charity.name} for ${donation.partnership.campaign.name}`}</p>
                <p className="mt-0.75 text-[0.5rem] leading-[1.15] text-stone-500">
                  {donation.tag}
                </p>
              </div>
            </div>
          </details>
          <details className="group grid border-t border-t-stone-300 px-5 py-2" id="status">
            <summary className="block">
              <Forward className="me-3 inline-block size-6 rounded-full border border-stone-300 p-1.5 align-middle transition group-open:rotate-90 group-open:border-stone-500" />
              {'Status '}
              <span className="rounded-sm bg-blue-900 px-1.25 py-0.75 text-[0.62rem] text-blue-200">
                {sentenceCase(donation.status)}
              </span>
            </summary>
            <div className="mb-3 flex items-stretch gap-2.75">
              <span className="mx-3 w-px bg-gradient-to-b from-stone-500 via-stone-500 to-transparent"></span>
              <DonationStatusPara
                donation={donation}
                className="pt-1 text-xs leading-[1.25] text-stone-600"
              />
            </div>
          </details>
          <details className="group grid border-t border-t-stone-300 px-5 py-2" id="timeline" open>
            <summary className="block">
              <Forward className="me-3 inline-block size-6 rounded-full border border-stone-300 p-1.5 align-middle transition group-open:rotate-90 group-open:border-stone-500" />
              {'Timeline '}
              <span className="text-stone-500">{progress()}/3</span>
            </summary>
            <ol>
              <DonationList donation={donation} current={progress()} />
              <RemittanceList donation={donation} current={progress()} />
              <DeliveryList donation={donation} current={progress()} />
            </ol>
          </details>
          <aside className="mt-auto grid grid-cols-2 gap-2 px-5 py-2">
            <article className="grid aspect-[4/3] content-between rounded-sm border border-stone-300 px-2 py-2 text-xs leading-[1.15]">
              <p>
                Promotion panel for
                <br /> the fundraising partner
              </p>
              <Link
                className="justify-self-start rounded-lg border border-stone-300 px-2 py-1 text-[0.5rem]"
                href={`/merchants/${donation.partnership.merchant.slug}`}
              >
                Learn more
              </Link>
            </article>
            <article className="grid aspect-[4/3] content-between rounded-sm border border-stone-300 px-2 py-2 text-xs leading-[1.15]">
              <p>
                Promotion panel for
                <br /> the charity organisation
              </p>
              <Link
                className="justify-self-start rounded-lg border border-stone-300 px-2 py-1 text-[0.5rem]"
                href={`/charities/${donation.partnership.campaign.charity.slug}`}
              >
                Learn more
              </Link>
            </article>
          </aside>
        </div>
      </main>
    </FollowProvider>
  );
}
