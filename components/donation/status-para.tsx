'use client';
import DateText from '@/components/reports/date-text';
import { getFutureDate } from '@/libraries/utilities';
import { Donation } from '@/services/reporting/types';
import { DonationStatus } from '@prisma/client';

export default function DonationStatusPara({
  className = 'px-4 -mt-2 pb-4 text-sm leading-[1.25] text-stone-500',
  donation,
}: {
  className?: string;
  donation: Donation;
}) {
  return (
    <p className={className}>
      {donation.status === DonationStatus.ACKNOWLEDGED && (
        <>
          This donation has been acknowledged by {donation.partnership.merchant.name} with reference{' '}
          {donation.acknowledgement.tag}. A remittance advice will be issued by{' '}
          <DateText
            date={getFutureDate(
              donation.partnership.merchant.remittanceAdviceFrequency,
              donation.timestamp,
            )}
          />{' '}
          for donation remittance to the Trustees
        </>
      )}
      {donation.status === DonationStatus.ISSUED && (
        <>
          This donation has been issued in a remittance advice with reference{' '}
          {donation.acknowledgement.remittance?.tag} for {donation.partnership.merchant.name} to
          remit the donation to the Trustees by{' '}
          <DateText
            date={getFutureDate(
              donation.partnership.merchant.remittanceAdviceFrequency,
              donation.timestamp,
            )}
          />
        </>
      )}
      {donation.status === DonationStatus.DELAYED && (
        <>
          This donation has been delayed by {donation.partnership.merchant.name}. A reminder for
          donation remittance has been sent
        </>
      )}
      {donation.status === DonationStatus.REMITTED &&
        donation.partnership.service.trusteeships[0].bankAccount && (
          <>
            This donation has been remitted to the Trustees with reference{' '}
            {donation.acknowledgement.remittance?.remittanceRecords[0].tag}. A settlement will be
            scheduled by{' '}
            <DateText
              date={getFutureDate(
                donation.partnership.service.trusteeships[0].bankAccount
                  .settlementScheduleFrequency,
                donation.timestamp,
              )}
            />{' '}
            for the Trustees to release the donation to {donation.partnership.campaign.charity.name}
          </>
        )}
      {donation.status === DonationStatus.SCHEDULED && (
        <>
          This donation has been scheduled to be released by <DateText date={donation.dueRelease} />{' '}
          to the {donation.partnership.campaign.charity.name} by the Trustees
        </>
      )}
      {donation.status === DonationStatus.RELEASED && (
        <>This donation has been released to {donation.partnership.campaign.charity.name}</>
      )}
    </p>
  );
}
