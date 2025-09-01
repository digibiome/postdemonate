import CTA from '@/components/donations/cta';
import DonationDialog from '@/components/donations/dialog';
import Forward from '@/components/graphics/forward';
import Heart from '@/components/graphics/heart';
import Shake from '@/components/graphics/shake';
import Shield from '@/components/graphics/shield';
import { RM } from '@/libraries/utilities';
import { read } from '@/services/donation';
import { DonationStatus } from '@prisma/client';
import clsx from 'clsx';
import Image from 'next/image';
import Link from 'next/link';

export default async function Tag({ params }: { params: Promise<{ tag: string }> }) {
  const tag = decodeURIComponent((await params).tag);
  // const url = `${process.env.NEXT_PUBLIC_DEMO_URL}/donations/${tag}`;
  const donation = await read(tag);
  function progress() {
    switch (donation.status) {
      case DonationStatus.ACKNOWLEDGED:
        return 1;
      case DonationStatus.ISSUED:
        return 2;
      case DonationStatus.REMITTED:
        return 4;
      case DonationStatus.SCHEDULED:
      case DonationStatus.RELEASED:
        return 5;
      default:
        return 3;
    }
  }

  return (
    <main className="grid flex-1 grid-rows-[auto_1fr] text-sm lg:px-10">
      <header className="grid gap-y-2 px-5 py-2 sm:grid-rows-[auto_auto_1fr]">
        <hgroup className="overflow-hidden ps-2.5 text-ellipsis whitespace-nowrap sm:overflow-visible sm:whitespace-normal">
          <h1 className="inline font-semibold">Tracking </h1>
          <br className="hidden sm:block" />
          <p className="inline font-medium text-stone-500">
            {RM(donation.amount)}
            <span className="font-mono"> → </span>
            {donation.partnership.campaign.charity.name}
          </p>
        </hgroup>
        <ol
          aria-label="Progress"
          className="border-shine flex items-center gap-1.5 rounded border-[0.5px] border-transparent px-3 py-2 font-medium text-stone-500 opacity-90 sm:order-last sm:mt-auto"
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
        <CTA tag={donation.tag} />
      </header>
      <aside className="grid gap-2 px-5 py-2 text-[0.75rem] leading-[1.35] tracking-[0.35] text-stone-100">
        <article className="relative isolate flex flex-col rounded border border-stone-300">
          <Image
            className="absolute inset-0 -z-10 h-full w-full rounded object-cover brightness-75"
            src={`/assets/merchants/${donation.partnership.merchant.slug}/hero.jpg`}
            alt=""
            width={1080}
            height={720}
          />
          <div className="absolute inset-0 -z-10 h-full w-full rounded bg-black/5 mask-t-from-25% mask-t-to-50% backdrop-blur-2xl"></div>
          <Link
            className="flex justify-between p-2 text-base font-semibold"
            href={`/merchants/${donation.partnership.merchant.slug}`}
          >
            <span className="inline-flex items-center rounded bg-black/25 px-2 backdrop-blur">
              {donation.partnership.merchant.name}
            </span>
            <Image
              className="size-8 rounded"
              src={`/assets/merchants/${donation.partnership.merchant.slug}/logo.png`}
              alt=""
              width={48}
              height={48}
            />
          </Link>
          <p className="mt-auto p-4">
            {donation.partnership.merchant.summary}
            <br />
            <Link
              className="font-semibold"
              href={`/merchants/${donation.partnership.merchant.slug}`}
            >
              <span className="absolute inset-0 h-full w-full rounded"></span>
              Learn more <Forward className="inline-block size-[0.5em] align-middle" />
            </Link>
          </p>
        </article>
        <article className="relative isolate flex flex-col overflow-hidden rounded border border-stone-300">
          <Image
            className="absolute inset-0 -z-10 h-full w-full object-cover brightness-75"
            src={`/assets/charities/${donation.partnership.campaign.charity.slug}/hero.jpg`}
            alt=""
            width={1080}
            height={720}
          />
          <div className="absolute inset-0 -z-10 h-full w-full bg-black/5 mask-t-from-25% mask-t-to-50% backdrop-blur-2xl"></div>
          <Link
            className="flex justify-between p-2 text-base font-semibold"
            href={`/charities/${donation.partnership.campaign.charity.slug}`}
          >
            <span className="inline-flex items-center rounded bg-black/25 px-2 backdrop-blur">
              {donation.partnership.campaign.charity.name}
            </span>
            <Image
              className="size-8 rounded"
              src={`/assets/charities/${donation.partnership.campaign.charity.slug}/logo.png`}
              alt=""
              width={48}
              height={48}
            />
          </Link>
          <p className="mt-auto p-4">
            {donation.partnership.campaign.charity.summary}
            <br />
            <Link
              className="font-semibold"
              href={`/charities/${donation.partnership.campaign.charity.slug}`}
            >
              <span className="absolute inset-0 h-full w-full"></span>
              Learn more <Forward className="inline-block size-[0.5em] align-middle" />
            </Link>
          </p>
        </article>
      </aside>
      <DonationDialog donation={donation} progress={progress()} />
    </main>
  );
}
