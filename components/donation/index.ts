import type { TrackingDonation } from '@/services/tracking/donation';
import { selectTrackingStatus } from './status';
import { buildDonationSummaryView } from './summary';
import { buildTrackingTimeline, selectCurrentTrackingCode } from './timeline';
import type { DonationTrackingView } from './types';

export { selectTrackingStatus } from './status';
export { buildDonationSummaryView } from './summary';
export { buildTrackingTimeline, selectCurrentTrackingCode } from './timeline';
export type {
  DonationSummaryView,
  DonationTrackingView,
  TrackingRole,
  TrackingStatusTone,
  TrackingStatusView,
  TrackingTimelineCode,
  TrackingTimelineDetail,
  TrackingTimelineLink,
  TrackingTimelineNode,
} from './types';

export function buildDonationTrackingView(
  donation: TrackingDonation,
  timezone = donation.tracking[0]?.timezone ?? 'Asia/Kuala_Lumpur',
): DonationTrackingView {
  return {
    status: selectTrackingStatus(donation, timezone),
    timeline: buildTrackingTimeline(donation, timezone),
    currentCode: selectCurrentTrackingCode(donation.status),
  };
}
