import { Donation } from '@/services/reporting/types';
import List from '@/components/donations/lists/base';
import { getDate } from '@/libraries/utilities';
import { DonationStatus } from '@prisma/client';

export default function DeliveryList({
  className,
  donation,
  current,
}: {
  className?: string;
  donation: Donation;
  current: number;
}) {
  switch (donation.status) {
    case DonationStatus.RELEASED:
      return (
        <li className={className}>
          <List
            stage={5}
            current={current}
            details={{
              datestamp: getDate(
                donation.settlementSchedule?.settlementRecords?.[0]?.timestamp ||
                  donation.dueRelease,
              ),
              title: 'Donation delivered',
              description: `Delivery to ${donation.partnership.campaign.charity.name} confirmed`,
            }}
            primaryLink={{
              href: `/adv/${donation.settlementSchedule?.tag}?tag=${donation.tag}`,
              text: 'Settlement Advice',
            }}
            secondaryLink={{
              href: `/prc/${donation.settlementSchedule?.settlementRecords?.[0]?.tag}`,
              text: 'Payment Report',
            }}
          />
        </li>
      );
    default:
      return (
        <li className={className}>
          <List
            stage={6}
            current={current}
            details={{
              datestamp: getDate(donation.dueRelease),
              title: 'Expected delivery',
              description: `Expected delivery from the Trustees to ${donation.partnership.campaign.charity.name}`,
            }}
            primaryLink={
              donation.settlementSchedule
                ? {
                    href: `/pay/${donation.settlementSchedule.tag}?tag=${donation.tag}`,
                    text: 'Payment Advice',
                  }
                : undefined
            }
          />
        </li>
      );
  }
}
