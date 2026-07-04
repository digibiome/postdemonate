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
