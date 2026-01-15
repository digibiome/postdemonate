import { Donation } from '@/services/reporting/types';
import List from '@/components/donations/lists/base';
import { getDateTimeLocale, getDate } from '@/libraries/utilities';
import { DonationStatus } from '@prisma/client';

export default function AdviceList({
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
      return (
        <li className={className}>
          <List
            stage={2}
            current={current}
            details={{
              datestamp: getDate(donation.dueRemit),
              title: 'Remittance Advice',
              description: `Remittance advice will be issued to ${donation.partnership.merchant.name}`,
            }}
          />
        </li>
      );
    default:
      return (
        <li className={className}>
          <List
            stage={2}
            current={current}
            details={{
              datestamp: getDateTimeLocale(
                donation.acknowledgement.remittance?.createdAt || new Date(),
              ),
              title: 'Remittance advice issued',
              description: `Remittance advice has been issued to ${donation.partnership.merchant.name}`,
            }}
            primaryLink={{
              href: `/rem/${donation.acknowledgement.remittance?.tag}?tag=${donation.acknowledgement.tag}`,
              text: 'Remittance Advice',
            }}
          />
        </li>
      );
  }
}
