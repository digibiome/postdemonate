'use client';
import dynamic from 'next/dynamic';
import type { Donation } from '@/services/reporting/types';
import Link from 'next/link';
import Image from 'next/image';
import Forward from '@/components/graphics/forward';
import clsx from 'clsx';
const PlainTimeDate = dynamic(() => import('@/components/tracking/plain-timedate'), { ssr: false });

export default function SettlementTimeline({
  className,
  donation,
}: {
  className?: string;
  donation: Donation;
}) {
  return (
    <li className={clsx(className, 'border-y-[0.5px] border-y-stone-300 px-5 py-4')}>
      {donation.settlementSchedule ? (
        <>
          <time className="timeline__time" dateTime="">
            <PlainTimeDate date={donation.settlementSchedule.settlementRecords[0].timestamp} />
          </time>
          <p className="timeline__status">
            DonAid has confirmed the donation release
            <Link
              className="timeline__report"
              href={`/rep/${donation.settlementSchedule.settlementRecords[0].tag}`}
            >
              Settlement receipt <Forward className="timeline__linkicon" />
            </Link>
          </p>
          <p className="timeline__desc">
            <span>This campaign is organised by</span>
            <Link
              className="timeline__profilelink"
              href={`/charities/${donation.partnership.campaign.charity.slug}`}
            >
              <Image
                className="timeline__profile"
                src={`/assets/charities/${donation.partnership.campaign.charity.slug}/logo.png`}
                alt=""
                width={40}
                height={40}
              />
              <span className="timeline__profilename">
                {donation.partnership.campaign.charity.name}
                <Forward className="timeline__linkicon" />
              </span>
            </Link>
          </p>
          <Image
            className="timeline__image"
            src={`/assets/campaigns/${donation.partnership.campaign.slug}/${donation.partnership.campaign.charity.slug}.png`}
            width={540}
            height={540}
            alt=""
          />
          <p className="timeline__message">
            {`${donation.partnership.campaign.message}`}
            <a className="timeline__ctalink" href={`https://${donation.partnership.campaign.url}`}>
              {`${donation.partnership.campaign.cta}`}
              <Forward className="timeline__ctaicon" />
            </a>
          </p>
        </>
      ) : (
        <>
          <time className="timeline__time font-normal text-stone-400" dateTime="">
            <PlainTimeDate date={donation.dueRelease} />
          </time>
          <p className="timeline__status text-stone-400">Donation will be released</p>
        </>
      )}
    </li>
  );
}
