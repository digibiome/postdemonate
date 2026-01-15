'use client';
import dynamic from 'next/dynamic';
import type { Donation } from '@/services/reporting/types';
import Image from 'next/image';
import Link from 'next/link';
import Forward from '@/components/graphics/forward';
import clsx from 'clsx';
const PlainTimeDate = dynamic(() => import('@/components/tracking/plain-timedate'), { ssr: false });

export default function AcknowledgementTimeline({
  className,
  donation,
}: {
  className?: string;
  donation: Donation;
}) {
  return (
    <li className={clsx(className, 'border-y-[0.5px] border-y-stone-300 px-5 py-4')}>
      <time className="timeline__time" dateTime="">
        <PlainTimeDate date={donation.timestamp} />
      </time>
      <p className="timeline__status">
        Donation verified
        <Link
          className="timeline__report"
          href={`/ack/${donation.acknowledgement.tag}?tag=${donation.tag}`}
        >
          Acknowledgement report <Forward className="timeline__linkicon" />
        </Link>
      </p>
      <p className="timeline__desc">
        <span>This donation was made through</span>
        <Link
          className="timeline__profilelink"
          href={`/merchants/${donation.partnership.merchant.slug}`}
        >
          <Image
            className="timeline__profile"
            src={`/assets/merchants/${donation.partnership.merchant.slug}/logo.png`}
            alt=""
            width={40}
            height={40}
          />
          <span className="timeline__profilename">
            {donation.point.site.name}
            <Forward className="timeline__linkicon" />
          </span>
        </Link>
      </p>
      <Image
        className="timeline__image"
        src={`/assets/campaigns/${donation.partnership.campaign.slug}/${donation.partnership.merchant.slug}.png`}
        width={540}
        height={540}
        alt=""
      />
      <p className="timeline__message">
        {`${donation.partnership.message}`}
        <a className="timeline__ctalink" href={`https://${donation.partnership.url}`}>
          {`${donation.partnership.cta}`}
          <Forward className="timeline__ctaicon" />
        </a>
      </p>
    </li>
  );
}
