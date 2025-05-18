'use client';
import dynamic from 'next/dynamic';
import type { Donation } from '@/services/donation';
import Link from 'next/link';
import Forward from '@/components/graphics/forward';
import clsx from 'clsx';
const PlainTimeDate = dynamic(() => import('@/components/tracking/plain-timedate'), { ssr: false });

export default function RemittanceSupplementaryTimeline({
  className,
  donation,
}: {
  className?: string;
  donation: Donation;
}) {
  return (
    <>
      {donation.remittanceSupplementaries &&
        donation.remittanceSupplementaries.map((supp) => (
          <li
            key={supp.id}
            className={clsx(className, 'border-y-[0.5px] border-y-stone-300 px-5 py-4')}
          >
            <time className="timeline__time" dateTime="">
              <PlainTimeDate text={supp.createdAt.toISOString()} />
            </time>
            <p className="timeline__status">
              DonAid has notified {donation.merchantName} for the delayed remittance
              <Link className="timeline__report" href={`/supp/${supp.id}`}>
                Supplementary <Forward className="timeline__linkicon" />
              </Link>
            </p>
          </li>
        ))}
    </>
  );
}
