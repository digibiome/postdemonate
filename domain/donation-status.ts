import type { DonationStatus, TrackingStatus } from '@/database/resources/enums';

type StatusRules = {
  /** Who has to act next, as the status card shows it. */
  holder: 'partner' | 'trustee' | 'charity';
  /**
   * The part of the timeline that is current. This differs from the holder on purpose: a pending
   * donation is still with the trustee, but the timeline has moved on to its delivery.
   */
  stage: 'DON' | 'REM' | 'DLV';
  /** Whether the partner's money has reached the trustee. */
  remitted: boolean;
  /** What followers are told. Statuses that share one do not notify them twice. */
  tracking: TrackingStatus;
};

/** What each donation status means, in the order that a donation moves through them. */
const RULES = {
  ACKNOWLEDGED: { holder: 'partner', stage: 'DON', remitted: false, tracking: 'TRACKING' },
  ISSUED: { holder: 'partner', stage: 'DON', remitted: false, tracking: 'TRACKING' },
  DELAYED: { holder: 'partner', stage: 'DON', remitted: false, tracking: 'DELAYED' },
  REMITTED: { holder: 'trustee', stage: 'REM', remitted: true, tracking: 'REMITTED' },
  SCHEDULED: { holder: 'trustee', stage: 'REM', remitted: true, tracking: 'REMITTED' },
  PENDING: { holder: 'trustee', stage: 'DLV', remitted: true, tracking: 'PENDING' },
  RELEASED: { holder: 'charity', stage: 'DLV', remitted: true, tracking: 'RELEASED' },
} as const satisfies Record<DonationStatus, StatusRules>;

export type { DonationStatus };
export type DonationHolder = StatusRules['holder'];
export type DonationStageCode = StatusRules['stage'];

export const DONATION_STATUSES = Object.keys(RULES) as DonationStatus[];

export function statusRules(status: DonationStatus): StatusRules {
  return RULES[status];
}

/** The donation statuses that followers see as this one. */
export function statusesTrackedAs(tracking: TrackingStatus) {
  return DONATION_STATUSES.filter((status) => RULES[status].tracking === tracking);
}
