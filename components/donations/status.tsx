'use client';
import { getDate, getFutureDate } from '@/libraries/utilities';
import { Donation } from '@/services/donation';
import { DonationStatus } from '@prisma/client';
import Link from 'next/link';

export default function DonationStatusPara({
  className,
  donation,
}: {
  className?: string;
  donation: Donation;
}) {
  switch (donation.status) {
    case DonationStatus.ACKNOWLEDGED:
      return (
        <p className={className}>
          This donation has been acknowledged by{' '}
          <Link
            className="underline"
            href={`/ack/${donation.acknowledgement.tag}&don=${donation.tag}`}
          >
            acknowledged
          </Link>
          {' by '}
          {donation.partnership.merchant.name}. A remittance advice will be issued by{' '}
          {getDate(
            getFutureDate(
              donation.partnership.merchant.remittanceAdviceFrequency,
              donation.timestamp,
            ),
          )}{' '}
          for remittance to the Trustees
        </p>
      );
    case DonationStatus.ISSUED:
      return (
        <p className={className}>
          This donation has been issued in{' '}
          <Link
            className="underline"
            href={`/rem/${donation.acknowledgement.remittance?.tag}?don=${donation.tag}&ack=${donation.acknowledgement.tag}`}
          >
            a remittance advice
          </Link>{' '}
          for {donation.partnership.merchant.name} to remit the donation to the Trustees by{' '}
          {getDate(donation.dueRemit)}
        </p>
      );
    case DonationStatus.DELAYED:
      return (
        <p className={className}>
          This donation has been delayed by {donation.partnership.merchant.name}.{' '}
          <Link
            className="underline"
            href={`/supp/${donation.acknowledgement.remittance?.remittanceSupplementaries[0].tag}`}
          >
            A reminder
          </Link>{' '}
          for remittance has been sent
        </p>
      );
    case DonationStatus.REMITTED:
      return (
        <p className={className}>
          This donation has been{' '}
          <Link
            className="underline"
            href={`/rec/${donation.acknowledgement.remittance?.remittanceRecords[0].tag}`}
          >
            remitted
          </Link>{' '}
          to the Trustees. A payment advice will be scheduled by{' '}
          {getDate(
            getFutureDate(
              donation.partnership.service.trusteeships[0]?.bankAccount
                ?.settlementScheduleFrequency || '0 1 * * *',
              donation.timestamp,
            ),
          )}{' '}
          for the Trustees to pay out to the charity
        </p>
      );
    case DonationStatus.SCHEDULED:
      return (
        <p className={className}>
          This donation has been{' '}
          <Link className="underline" href={`/sch/${donation.settlementSchedule?.tag}`}>
            scheduled
          </Link>{' '}
          to be delivered by {getDate(donation.dueRelease)} to the{' '}
          {donation.partnership.campaign.charity.name}
        </p>
      );
    default:
      return (
        <p className={className}>
          This donation has been delivered to {donation.partnership.campaign.charity.name}
        </p>
      );
  }
}
