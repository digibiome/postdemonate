'use client';
import dynamic from 'next/dynamic';
import type { Donation } from '@/services/reporting/types';
import Link from 'next/link';
import Forward from '@/components/graphics/forward';
import clsx from 'clsx';
import { getFutureDate } from '@/libraries/utilities';
const PlainTimeDate = dynamic(() => import('@/components/tracking/plain-timedate'), { ssr: false });

export default function SettlementScheduleTimeline({
  className,
  donation,
}: {
  className?: string;
  donation: Donation;
}) {
  if (!donation.partnership.service.trusteeships[0].bankAccount) {
    throw new Error("Trustee doesn't have a bank account");
  }
  return (
    <li className={clsx(className, 'border-y-[0.5px] border-y-stone-300 px-5 py-4')}>
      {donation.settlementSchedule ? (
        <>
          <time className="timeline__time" dateTime="">
            <PlainTimeDate date={donation.settlementSchedule.createdAt} />
          </time>
          <p className="timeline__status">
            DonAid notified {donation.partnership.campaign.charity.name} for the settlement
            <Link
              className="timeline__report"
              href={`/sch/${donation.settlementSchedule.tag}?tag=${donation.tag}`}
            >
              Settlement Advice <Forward className="timeline__linkicon" />
            </Link>
          </p>
        </>
      ) : (
        <>
          <time className="timeline__time font-normal text-stone-400" dateTime="">
            <PlainTimeDate
              date={getFutureDate(
                donation.partnership.service.trusteeships[0].bankAccount
                  .settlementScheduleFrequency,
              )}
            />
          </time>
          <p className="timeline__status text-stone-400">DonAid will advise for donation release</p>
        </>
      )}
    </li>
  );
}
