export type TrackingRole = 'partner' | 'trustee' | 'charity';
export type TrackingStatusTone = 'brand' | 'warning';
export type TrackingTimelineCode = 'DON' | 'REM' | 'DLV';

export type TrackingTimelineLink = {
  href: string;
  label: string;
};

export type TrackingTimelineDetail = {
  description: string;
  link?: TrackingTimelineLink;
  tone?: 'primary' | 'muted';
};

export type TrackingTimelineNode = {
  code: TrackingTimelineCode;
  date: Date;
  title: string;
  details: TrackingTimelineDetail[];
  state: 'past' | 'current' | 'future';
  defaultOpen: boolean;
};

export type TrackingStatusView = {
  label: string;
  tone: TrackingStatusTone;
  role: TrackingRole;
  description: string;
};

export type DonationTrackingView = {
  status: TrackingStatusView;
  timeline: TrackingTimelineNode[];
  currentCode: TrackingTimelineCode;
};

export type DonationSummaryView = {
  tag: string;
  amount: string;
  merchant: string;
  merchantHref: string;
  campaign: string;
  campaignHref: string;
  charity: string;
  charityHref: string;
  hero: string;
  created: string;
  createdSentence: string;
  dueRemit: string;
  dueRelease: string;
  acknowledgementHref: string;
  timelineHref: string;
  notificationHref: string;
};
