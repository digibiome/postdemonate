'use client';
import dynamic from 'next/dynamic';
import type { Donation } from '@/services/reporting/types';
import Link from 'next/link';
import Forward from '@/components/graphics/forward';
import clsx from 'clsx';
import { getNextOccurrence } from '@/system/scheduling/cron';
const PlainTimeDate = dynamic(() => import('@/components/tracking-stub/plain-timedate'), { ssr: false });

export default function RemittanceAdviceTimeline({
  className,
  donation,
}: {
  className?: string;
  donation: Donation;
}) {
  return (
    <li className={clsx(className, 'border-y-[0.5px] border-y-stone-300 px-5 py-4')}>
      {donation.acknowledgement.remittance ? (
        <>
          <time className="timeline__time" dateTime="">
            <PlainTimeDate date={donation.acknowledgement.remittance.createdAt} />
          </time>
          <p className="timeline__status">
            DonAid has notified {donation.partnership.merchant.name} for remittance
            <Link
              className="timeline__report"
              href={`/rem/${donation.acknowledgement.remittance.tag}`}
            >
              Remittance advice <Forward className="timeline__linkicon" />
            </Link>
          </p>
        </>
      ) : (
        <>
          <time className="timeline__time font-normal text-stone-400" dateTime="">
            <PlainTimeDate
              date={getNextOccurrence(donation.partnership.merchant.remittanceAdviceFrequency)}
            />
          </time>
          <p className="timeline__status text-stone-400">
            DonAid will notify {donation.partnership.merchant.name} for remittance
          </p>
        </>
      )}
    </li>
  );
}
