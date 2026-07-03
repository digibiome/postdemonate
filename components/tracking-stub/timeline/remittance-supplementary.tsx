'use client';
import type { Donation } from '@/services/reporting/types';
import Forward from '@/components/graphics/forward';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import clsx from 'clsx';
const PlainTimeDate = dynamic(() => import('@/components/tracking-stub/plain-timedate'), { ssr: false });

export default function RemittanceSupplementaryTimeline({
  className,
  donation,
}: {
  className?: string;
  donation: Donation;
}) {
  return (
    <>
      {donation.acknowledgement.remittance?.remittanceSupplementaries &&
        donation.acknowledgement.remittance.remittanceSupplementaries.length > 0 &&
        donation.acknowledgement.remittance.remittanceSupplementaries.map((supp) => (
          <li
            key={supp.tag}
            className={clsx(className, 'border-y-[0.5px] border-y-stone-300 px-5 py-4')}
          >
            <time className="timeline__time" dateTime="">
              <PlainTimeDate date={supp.createdAt} />
            </time>
            <p className="timeline__status">
              DonAid has notified {donation.partnership.merchant.name} for the delayed remittance
              <Link className="timeline__report" href={`/supp/${supp.tag}`}>
                Supplementary <Forward className="timeline__linkicon" />
              </Link>
            </p>
          </li>
        ))}
    </>
  );
}
