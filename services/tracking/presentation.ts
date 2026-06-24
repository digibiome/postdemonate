import { DonationStatus } from '@/database/resources/enums';
import { getDateTimeLocale } from '@/libraries/temporal';
import type { TrackingDonation } from '@/services/tracking/donation';

export type TrackingRole = 'partner' | 'trustee' | 'charity';
export type TrackingStatusTone = 'brand' | 'warning';
export type TrackingTimelineCode = 'DON' | 'DLY' | 'REM' | 'DLV';

export type TrackingTimelineLink = {
  href: string;
  label: string;
};

export type TrackingTimelineNode = {
  code: TrackingTimelineCode;
  date: Date;
  title: string;
  description: string;
  links: TrackingTimelineLink[];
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

function name(value: string | null, fallback: string) {
  return value?.trim() || fallback;
}

function reportLink(path: string, report: string, donationTag: string) {
  return `${path}/${encodeURIComponent(report)}?tag=${encodeURIComponent(donationTag)}`;
}

function dateLabel(date: Date, timezone: string) {
  return getDateTimeLocale(date, timezone);
}

export function selectTrackingStatus(
  donation: TrackingDonation,
  timezone = 'Asia/Kuala_Lumpur',
): TrackingStatusView {
  const partner = name(donation.partnership.merchant.name, 'the Partner');
  const charity = name(donation.partnership.campaign.charity.name, 'the Charity');
  const dueRemit = dateLabel(donation.dueRemit, timezone);
  const dueRelease = dateLabel(donation.dueRelease, timezone);

  switch (donation.status) {
    case DonationStatus.ACKNOWLEDGED:
      return {
        label: 'Acknowledged',
        tone: 'brand',
        role: 'partner',
        description: `This donation has been acknowledged by ${partner}. A remittance advice will be issued by ${dueRemit} for remittance to the Trustees`,
      };
    case DonationStatus.ISSUED:
      return {
        label: 'Issued',
        tone: 'warning',
        role: 'partner',
        description: `This donation has been issued in a remittance advice for ${partner} to remit the donation to the Trustees by ${dueRemit}`,
      };
    case DonationStatus.DELAYED:
      return {
        label: 'Notified',
        tone: 'warning',
        role: 'partner',
        description: `This donation has been delayed by ${partner}. A reminder for remittance has been sent`,
      };
    case DonationStatus.REMITTED:
      return {
        label: 'Remitted',
        tone: 'brand',
        role: 'trustee',
        description: `This donation has been remitted to the Trustees. A payment advice will be scheduled by ${dueRelease} for the Trustees`,
      };
    case DonationStatus.SCHEDULED:
      return {
        label: 'Scheduled',
        tone: 'brand',
        role: 'trustee',
        description: `This donation has been scheduled to be delivered by ${dueRelease} to ${charity}`,
      };
    case DonationStatus.PENDING:
      return {
        label: 'Notified',
        tone: 'warning',
        role: 'trustee',
        description: `Delivery of this donation by the Trustees to ${charity} has been delayed. A follow-up notification has been sent`,
      };
    case DonationStatus.RELEASED:
      return {
        label: 'Released',
        tone: 'brand',
        role: 'charity',
        description: `This donation has been delivered to ${charity}`,
      };
  }
}

function selectCurrentCode(status: TrackingDonation['status']): TrackingTimelineCode {
  switch (status) {
    case DonationStatus.ACKNOWLEDGED:
      return 'DON';
    case DonationStatus.ISSUED:
    case DonationStatus.REMITTED:
      return 'REM';
    case DonationStatus.DELAYED:
      return 'DLY';
    case DonationStatus.SCHEDULED:
    case DonationStatus.PENDING:
    case DonationStatus.RELEASED:
      return 'DLV';
  }
}

export function buildTrackingTimeline(donation: TrackingDonation): TrackingTimelineNode[] {
  const currentCode = selectCurrentCode(donation.status);
  const partner = name(donation.partnership.merchant.name, 'the Partner');
  const charity = name(donation.partnership.campaign.charity.name, 'the Charity');
  const site = name(donation.point.site.name, partner);
  const remittance = donation.acknowledgement.remittance;
  const settlement = donation.settlement;
  const supplementaries = remittance?.remittanceSupplementaries ?? [];
  const latestSupplementary = supplementaries.at(-1);
  const incomingReconciliation = remittance?.creditReconciliations.at(-1)?.reconciliation;
  const outgoingReconciliation = settlement?.debitReconciliations.at(-1)?.reconciliation;
  const remittedStatuses: TrackingDonation['status'][] = [
    DonationStatus.REMITTED,
    DonationStatus.SCHEDULED,
    DonationStatus.PENDING,
    DonationStatus.RELEASED,
  ];
  const remitted = remittedStatuses.includes(donation.status);
  const released = donation.status === DonationStatus.RELEASED;

  const nodes: Omit<TrackingTimelineNode, 'state' | 'defaultOpen'>[] = [
    {
      code: 'DON',
      date: donation.createdAt,
      title: 'Donation made',
      description: `Donation made at ${site}`,
      links: [
        {
          label: 'Acknowledgement Report',
          href: reportLink('/ack', donation.acknowledgement.tag, donation.tag),
        },
      ],
    },
  ];

  if (latestSupplementary) {
    nodes.push({
      code: 'DLY',
      date: latestSupplementary.createdAt,
      title: 'Remittance delayed',
      description: 'Now expected remittance to the Trustees',
      links: [
        {
          label: 'Remittance Reminder',
          href: reportLink('/rmd', latestSupplementary.tag, donation.tag),
        },
      ],
    });
  }

  const remittanceLinks: TrackingTimelineLink[] = [];
  if (remittance?.tag && remittance.issuedAt) {
    remittanceLinks.push({
      label: 'Remittance Advice',
      href: reportLink('/rem', remittance.tag, donation.tag),
    });
  }
  if (incomingReconciliation) {
    remittanceLinks.push({
      label: 'Reconciliation Report',
      href: reportLink('/rec', incomingReconciliation.tag, donation.tag),
    });
  }
  nodes.push({
    code: 'REM',
    date: remitted
      ? (donation.remittedAt ?? remittance?.receivedAt ?? donation.dueRemit)
      : donation.dueRemit,
    title: remitted ? 'Donation remitted' : 'Expected remittance',
    description: remitted
      ? 'Received into the Trustee account'
      : 'Expected remittance to the Trustees',
    links: remittanceLinks,
  });

  const deliveryLinks: TrackingTimelineLink[] = [];
  if (settlement?.tag) {
    deliveryLinks.push({
      label: 'Payment Advice',
      href: reportLink('/adv', settlement.tag, donation.tag),
    });
  }
  if (outgoingReconciliation) {
    deliveryLinks.push({
      label: 'Reconciliation Report',
      href: reportLink('/rec', outgoingReconciliation.tag, donation.tag),
    });
  }
  nodes.push({
    code: 'DLV',
    date: released
      ? (donation.releasedAt ?? settlement?.releasedAt ?? donation.dueRelease)
      : donation.dueRelease,
    title:
      donation.status === DonationStatus.PENDING
        ? 'Delivery delayed'
        : released
          ? 'Donation released'
          : 'Expected delivery',
    description:
      donation.status === DonationStatus.PENDING
        ? `Now expected delivery from the Trustees to ${charity}`
        : released
          ? `Delivery to ${charity} confirmed`
          : `Expected delivery from the Trustees to ${charity}`,
    links: deliveryLinks,
  });

  const currentIndex = nodes.findIndex(({ code }) => code === currentCode);
  return nodes.map((node, index) => ({
    ...node,
    state: index < currentIndex ? 'past' : index === currentIndex ? 'current' : 'future',
    defaultOpen: index === currentIndex,
  }));
}

export function buildDonationTrackingView(
  donation: TrackingDonation,
  timezone = donation.tracking[0]?.timezone ?? 'Asia/Kuala_Lumpur',
): DonationTrackingView {
  const currentCode = selectCurrentCode(donation.status);
  return {
    status: selectTrackingStatus(donation, timezone),
    timeline: buildTrackingTimeline(donation),
    currentCode,
  };
}
