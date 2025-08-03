import { Donation } from '@/services/donation';
import DonationTimeline from './timeline';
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
          <DonationTimeline
            stage={3}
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
              href: `/pay/${donation.settlementSchedule?.tag}?tag=${donation.tag}`,
              text: 'Payment Advice',
            }}
            secondaryLink={{
              href: `/prc/${donation.settlementSchedule?.settlementRecords?.[0]?.tag}`,
              text: 'Reconciliation Report',
            }}
          />
        </li>
      );
    default:
      return (
        <li className={className}>
          <DonationTimeline
            stage={3}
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
