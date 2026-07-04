import type { TrackingDonation } from '@/services/tracking/donation';
import TimelineList from './list';
import { timelineNodes } from './functions';

export default function DonationTimeline({
  donation,
  timezone = donation.tracking[0]?.timezone ?? 'Asia/Kuala_Lumpur',
}: {
  donation: TrackingDonation;
  timezone?: string;
}) {
  return <TimelineList nodes={timelineNodes(donation, timezone)} timezone={timezone} />;
}
