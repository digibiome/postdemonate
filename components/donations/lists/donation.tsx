import { Donation } from '@/services/reporting/types';
import List from '@/components/donations/lists/base';
import { getDateTimeLocale } from '@/libraries/utilities';

export default function DonationList({
  className,
  donation,
  current,
}: {
  className?: string;
  donation: Donation;
  current: number;
}) {
  return (
    <li className={className}>
      <List
        stage={1}
        current={current}
        details={{
          datestamp: getDateTimeLocale(donation.timestamp),
          title: 'Donation made',
          description: `Donation made at ${donation.point.site.name}`,
        }}
        primaryLink={{
          href: `/ack/${donation.acknowledgement.tag}?tag=${donation.tag}`,
          text: 'Acknowledgement Report',
        }}
      />
    </li>
  );
}
