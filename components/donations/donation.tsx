import { Donation } from '@/services/donation';
import DonationTimeline from './timeline';
import { getDate } from '@/libraries/utilities';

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
      <DonationTimeline
        stage={1}
        current={current}
        details={{
          datestamp: getDate(donation.timestamp),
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
