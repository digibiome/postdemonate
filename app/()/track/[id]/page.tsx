import { RM } from '@/libraries/utilities';
import { QRCodeSVG } from 'qrcode.react';
import Image from 'next/image';
import Link from 'next/link';
import Timid from '@/components/tracking/timid';
import Follow from '@/components/tracking/follow';
import Account from '@/components/tracking/account';
import Forward from '@/components/graphics/forward';
import FollowProvider from '@/components/tracking/provider';
import Status from '@/components/tracking/status';
import AcknowledgementTimeline from '@/components/tracking/timeline/acknowledgement';
import RemittanceAdviceTimeline from '@/components/tracking/timeline/remittance-advice';
import RemittanceTimeline from '@/components/tracking/timeline/remittance';
import SettlementScheduleTimeline from '@/components/tracking/timeline/settlement-schedule';
import SettlementTimeline from '@/components/tracking/timeline/settlement';
import QRDialog from '@/components/tracking/qr-dialog';
import QRButton from '@/components/tracking/qr-button';
import RemittanceSupplementaryTimeline from '@/components/tracking/timeline/remittance-supplementary';
import { track } from '@/services/tracking';

export default async function Tag({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}/donations/${id}`;
  const donation = (await track(id)).donation;
  const tag = donation.tag;

  return (
    <FollowProvider>
      <main className="grid sm:grid-cols-2 lg:px-10">
        <div
          className="grid h-[calc(100lvh-var(--header-height))] grid-rows-[auto_1fr] sm:col-[1/3]"
          id="tracking-hero"
        >
          <header className="grid grid-cols-2 px-5">
            <hgroup className="contents lg:flex lg:items-baseline lg:gap-x-2">
              <h1>Tracking</h1>
              <p className="col-span-2 min-w-0 overflow-hidden font-mono text-xs text-ellipsis whitespace-nowrap text-stone-500">
                {tag}
              </p>
            </hgroup>
            <Account className="col-[2] row-[1] justify-self-end" />
          </header>
          <picture className="col-[1] row-[2] mx-5 my-4 overflow-hidden rounded-xl bg-stone-900/90">
            <Image
              className="h-full w-full rounded-xl [mask-image:linear-gradient(white_50%,transparent)] object-cover"
              src={`/assets/campaigns/${donation.partnership.campaign.slug}/hero.png`}
              width={720}
              height={240}
              alt=""
            />
          </picture>
          <article className="relative isolate col-[1] row-[2] flex flex-col px-7 py-6 sm:grid sm:grid-cols-2 sm:grid-rows-[auto_1fr_auto]">
            <h2 className="sm: order-3 mt-auto px-1.5 py-4 text-2xl leading-[1.1] text-white sm:col-[1/3] sm:row-[2]">
              {donation.partnership.campaign.name}
              <Link href={`/campaigns/${donation.partnership.campaign.slug}`}>
                {/* <span className="absolute inset-x-5 inset-y-4 z-0 rounded-xl"></span> */}
                <span className="sr-only">Visit Campaign</span>
                <Forward className="hidden size-3" />
              </Link>
            </h2>
            <dl className="contents">
              <div className="order-2 flex items-stretch sm:col-[2] sm:row-[1] sm:justify-self-end">
                <dd>
                  <QRButton className="rounded-xl bg-stone-200 p-2.5" />
                  <span className="sr-only">Donation</span>
                </dd>
                <dt className="flex grow justify-between sm:grow-0 sm:justify-normal">
                  <p className="grid items-center rounded-xl bg-stone-200 px-3 py-1 text-lg leading-none font-medium">
                    {RM(donation.amount)}
                  </p>
                  <Status donationTag={donation.tag} donationStatus={donation.status} />
                </dt>
              </div>
              <div className="relative order-1 flex items-stretch sm:col-[1/2] sm:row-[1]">
                <dd>
                  <Image
                    className="aspect-square h-full w-auto rounded-xl border-[0.5px] border-stone-300 bg-stone-200 object-contain p-2"
                    src={`/assets/merchants/${donation.partnership.merchant.slug}/logo.png`}
                    alt=""
                    width={24}
                    height={24}
                  />
                  <span className="sr-only">From</span>
                </dd>
                <dt className="grid grow content-center rounded-xl bg-stone-200 px-3 py-1 sm:grow-0">
                  <p className="text-sm leading-none font-medium">{` ${donation.partnership.merchant.name}`}</p>
                  <p className="text-xs leading-none text-stone-500 first-letter:uppercase">
                    <Timid date={donation.timestamp} />
                  </p>
                  <Link className="" href={`/merchants/${donation.partnership.merchant.slug}`}>
                    <span className="sr-only">{`Visit ${donation.partnership.merchant.name}`}</span>
                  </Link>
                </dt>
              </div>
              <div className="relative order-4 flex items-stretch sm:col-[1/3] sm:row-[3]">
                <dd>
                  <Image
                    className="h-full w-auto rounded-xl border-[0.5px] border-stone-300 bg-stone-200 p-2"
                    src={`/assets/charities/${donation.partnership.campaign.charity.slug}/logo.png`}
                    alt=""
                    width={24}
                    height={24}
                  />
                  <span className="sr-only">To</span>
                </dd>
                <dt className="relative grow rounded-xl bg-stone-200 px-3 py-1 sm:grow-0">
                  {` ${donation.partnership.campaign.charity.name}`}
                  <Link
                    className="before:absolute before:inset-0"
                    href={`/charities/${donation.partnership.campaign.charity.slug}`}
                  >
                    <span className="sr-only">{`Visit ${donation.partnership.campaign.charity.name}`}</span>
                    <Forward className="hidden size-3" />
                  </Link>
                </dt>
              </div>
            </dl>
            <QRDialog tag={tag}>
              <QRCodeSVG
                className="h-auto w-full max-w-56"
                value={url}
                size={128}
                level={'H'}
                bgColor="transparent"
                imageSettings={{
                  src: '/assets/donaid/donaid-qr-logo.svg',
                  width: 32,
                  height: 32,
                  excavate: true,
                }}
              />
            </QRDialog>
          </article>
        </div>
        <aside
          className="isolate grid grid-cols-1 grid-rows-2 px-5 py-5 text-white sm:sticky sm:top-0 sm:self-start"
          id="follow-whatsapp"
        >
          <picture className="-z-10 col-[1] row-[1/3] rounded-xl bg-stone-900/90">
            <Image
              className="h-[20vh] w-full rounded-xl [mask-image:linear-gradient(white_50%,transparent)] object-cover"
              width={1080}
              height={846}
              src="/assets/donaid/tracking-whatsapp.png"
              alt=""
            />
          </picture>
          <h2 className="carouseling__list col-[1] row-[1] self-end overflow-hidden [mask-image:linear-gradient(to_right,transparent,white,transparent)] text-3xl leading-none font-medium whitespace-nowrap uppercase">
            <span className="carouseling__item">Get notified to see the money arrive</span>
            <span aria-hidden="true" className="carouseling__item">
              Get notified to see the money arrive
            </span>
          </h2>
          <Follow className="col-[1] row-[2]" tag={donation.tag} />
        </aside>
        <aside className="text-stone-600" id="timeline">
          <ol>
            <AcknowledgementTimeline donation={donation} />
            <RemittanceAdviceTimeline donation={donation} />
            <RemittanceSupplementaryTimeline donation={donation} />
            <RemittanceTimeline donation={donation} />
            <SettlementScheduleTimeline donation={donation} />
            <SettlementTimeline donation={donation} />
          </ol>
        </aside>
      </main>
    </FollowProvider>
  );
}
