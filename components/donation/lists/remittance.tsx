import { Donation } from '@/services/reporting/types';
import List from '@/components/donations/lists/base';
import { getDate, getFutureDate } from '@/libraries/utilities';
import { DonationStatus } from '@prisma/client';

export default function RemittanceList({
  className,
  donation,
  current,
}: {
  className?: string;
  donation: Donation;
  current: number;
}) {
  switch (donation.status) {
    case DonationStatus.ACKNOWLEDGED:
    case DonationStatus.ISSUED:
    case DonationStatus.DELAYED:
      return (
        <li className={className}>
          <List
            stage={4}
            current={current}
            details={{
              datestamp: getDate(
                donation.status === DonationStatus.DELAYED
                  ? getFutureDate(
                      donation.partnership.service.trusteeships[0].bankAccount
                        ?.remittanceReconciliationFrequency || '0 0,12 * * *',
                      donation.dueRemit,
                    )
                  : donation.dueRemit,
              ),
              title: 'Expecting remittance',
              description: `Expecting remittance to the Trustees`,
            }}
          />
        </li>
      );
    default:
      return (
        <li className={className}>
          <List
            stage={5}
            current={current}
            details={{
              datestamp: getDate(donation.acknowledgement.remittance?.createdAt || new Date()),
              title: 'Remittance received',
              description: `Received into the Trustee account`,
            }}
            primaryLink={{
              href: `/rrc/${donation.acknowledgement.remittance?.remittanceRecords?.[0]?.tag}`,
              text: 'Remittance Record',
            }}
          />
        </li>
      );
  }
}
