'use client';
import dynamic from 'next/dynamic';
import type { Donation } from '@/services/donation';
import Link from 'next/link';
import Forward from '@/components/graphics/forward';
import clsx from 'clsx';
const PlainTimeDate = dynamic(() => import('@/components/tracking/plain-timedate'), { ssr: false });

export default function RemittanceTimeline({
  className,
  donation,
}: {
  className?: string;
  donation: Donation;
}) {
  return (
    <li className={clsx(className, 'border-y-[0.5px] border-y-stone-300 px-5 py-4')}>
      {donation.remittanceRecordTimestamp ? (
        <time className="timeline__time" dateTime="">
          <PlainTimeDate text={donation.remittanceRecordTimestamp} />
        </time>
      ) : (
        <time className="timeline__time font-normal text-stone-400" dateTime="">
          <PlainTimeDate text={donation.remittanceNextDueAt} />
        </time>
      )}
      {donation.remittanceRecordId ? (
        <p className="timeline__status">
          DonAid has notified {donation.merchantName} for remittance
          <Link className="timeline__report" href={`/rec/${donation.remittanceRecordId}`}>
            Remittance receipt <Forward className="timeline__linkicon" />
          </Link>
        </p>
      ) : (
        <p className="timeline__status text-stone-400">
          {donation.merchantName} will remit the donation
        </p>
      )}
    </li>
  );
}
