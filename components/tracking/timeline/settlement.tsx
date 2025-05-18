'use client';
import dynamic from 'next/dynamic';
import type { Donation } from '@/services/donation';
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
      {donation.settlementRecordTimestamp ? (
        <time className="timeline__time" dateTime="">
          <PlainTimeDate text={donation.settlementRecordTimestamp} />
        </time>
      ) : (
        <time className="timeline__time font-normal text-stone-400" dateTime="">
          <PlainTimeDate text={donation.settlementNextDueAt} />
        </time>
      )}
      {donation.settlementRecordId ? (
        <>
          <p className="timeline__status">
            DonAid has confirmed the donation release
            <Link className="timeline__report" href={`/stl/${donation.settlementRecordId}`}>
              Settlement receipt <Forward className="timeline__linkicon" />
            </Link>
          </p>
          <p className="timeline__desc">
            <span>This campaign is organised by</span>
            <Link className="timeline__profilelink" href={`/charities/${donation.charitySlug}`}>
              <Image
                className="timeline__profile"
                src={`/assets/charities/${donation.charitySlug}/logo.png`}
                alt=""
                width={40}
                height={40}
              />
              <span className="timeline__profilename">
                {donation.charityName}
                <Forward className="timeline__linkicon" />
              </span>
            </Link>
          </p>
          <Image
            className="timeline__image"
            src={`/assets/campaigns/${donation.campaignSlug}/${donation.charitySlug}.png`}
            width={540}
            height={540}
            alt=""
          />
          <p className="timeline__message">
            {`${donation.campaignMessage}`}
            <a className="timeline__ctalink" href={`https://${donation.campaignUrl}`}>
              {`${donation.campaignCta}`}
              <Forward className="timeline__ctaicon" />
            </a>
          </p>
        </>
      ) : (
        <p className="timeline__status text-stone-400">Trustee will release the donation</p>
      )}
    </li>
  );
}
