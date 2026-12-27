import { donationTimezone } from '@/domain/timezone';
import type { TrackingDonation } from '@/services/tracking/donation';
import TimelineList from './list';
import { timelineNodes } from './functions';

export default function DonationTimeline({ donation }: { donation: TrackingDonation }) {
  return <TimelineList nodes={timelineNodes(donation)} timezone={donationTimezone(donation)} />;
}
