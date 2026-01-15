'use client';
import dynamic from 'next/dynamic';
import type { Donation } from '@/services/reporting/types';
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
  if (!donation.acknowledgement.remittance) {
    return <></>;
  }
  return (
    <li className={clsx(className, 'border-y-[0.5px] border-y-stone-300 px-5 py-4')}>
      {donation.acknowledgement.remittance.receivedAt ? (
        <>
          <time className="timeline__time" dateTime="">
            <PlainTimeDate date={donation.acknowledgement.remittance.receivedAt} />
          </time>
          <p className="timeline__status">
            {donation.partnership.merchant.name} has remitted the donations
            <Link
              className="timeline__report"
              href={`/rec/${donation.acknowledgement.remittance.remittanceRecords[0].tag}`}
            >
              Remittance receipt <Forward className="timeline__linkicon" />
            </Link>
          </p>
        </>
      ) : (
        <>
          <time className="timeline__time font-normal text-stone-400" dateTime="">
            <PlainTimeDate date={donation.acknowledgement.remittance.dueBy} />
          </time>
          <p className="timeline__status text-stone-400">
            Expecting remittance from {donation.partnership.merchant.name}
          </p>
        </>
      )}
    </li>
  );
}
