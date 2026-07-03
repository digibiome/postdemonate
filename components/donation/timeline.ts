import { DonationStatus } from '@/database/resources/enums';
import type { TrackingDonation } from '@/services/tracking/donation';
import type { TrackingTimelineCode, TrackingTimelineDetail, TrackingTimelineNode } from './types';
import { displayName, reportLink } from './utilities';

export function selectCurrentTrackingCode(
  status: TrackingDonation['status'],
): TrackingTimelineCode {
  switch (status) {
    case DonationStatus.ACKNOWLEDGED:
    case DonationStatus.ISSUED:
    case DonationStatus.DELAYED:
      return 'DON';
    case DonationStatus.REMITTED:
    case DonationStatus.SCHEDULED:
      return 'REM';
    case DonationStatus.PENDING:
    case DonationStatus.RELEASED:
      return 'DLV';
  }
}

function trackingTime(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${value.hour}:${value.minute}${value.dayPeriod.toLowerCase()}`;
}

export function buildTrackingTimeline(
  donation: TrackingDonation,
  timezone = donation.tracking[0]?.timezone ?? 'Asia/Kuala_Lumpur',
): TrackingTimelineNode[] {
  const currentCode = selectCurrentTrackingCode(donation.status);
  const partner = displayName(donation.partnership.merchant.name, 'the Partner');
  const charity = displayName(donation.partnership.campaign.charity.name, 'the Charity');
  const site = displayName(donation.point.site.name, partner);
  const remittance = donation.acknowledgement.remittance;
  const settlement = donation.settlement;
  const latestSupplementary = remittance?.remittanceSupplementaries.at(-1);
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

  const donationDetails: TrackingTimelineDetail[] = [
    {
      description:
        donation.status === DonationStatus.ACKNOWLEDGED
          ? `Donation made at ${site}`
          : `Transaction was confirmed at ${site}`,
      link: {
        label: 'Acknowledgment report',
        href: reportLink('/ack', donation.acknowledgement.tag, donation.tag),
      },
    },
  ];

  if (remittance?.tag && remittance.issuedAt) {
    donationDetails.push({
      description: `At ${trackingTime(remittance.issuedAt, timezone)}, ${partner} was informed about the remittance due to Trustee account`,
      link: {
        label: 'Remittance advice',
        href: reportLink('/rem', remittance.tag, donation.tag),
      },
      tone: 'muted',
    });
  }

  if (latestSupplementary) {
    donationDetails.push({
      description: `At ${trackingTime(latestSupplementary.createdAt, timezone)}, ${partner} was reminded about the due remittance`,
      link: {
        label: 'Supplementary notice',
        href: reportLink('/rmd', latestSupplementary.tag, donation.tag),
      },
      tone: 'muted',
    });
  }

  const remittanceDetails: TrackingTimelineDetail[] = [];
  if (remitted) {
    remittanceDetails.push({
      description: 'Funds forwarded to Trustee clearing account',
      ...(incomingReconciliation
        ? {
            link: {
              label: 'Bank reconciliation report',
              href: reportLink('/rec', incomingReconciliation.tag, donation.tag),
            },
          }
        : {}),
    });
  }

  if (settlement?.tag) {
    remittanceDetails.push({
      description: `At ${trackingTime(settlement.createdAt, timezone)}, ${charity} was informed about the remittance due to Trustee account`,
      link: {
        label: 'Payment advice',
        href: reportLink('/adv', settlement.tag, donation.tag),
      },
      tone: 'muted',
    });
  }

  const deliveryDetails: TrackingTimelineDetail[] = [];
  if (released) {
    deliveryDetails.push({
      description: `Funds forwarded to ${charity}`,
      ...(outgoingReconciliation
        ? {
            link: {
              label: 'Bank reconciliation report',
              href: reportLink('/rec', outgoingReconciliation.tag, donation.tag),
            },
          }
        : {}),
    });
  } else if (donation.status === DonationStatus.PENDING) {
    deliveryDetails.push({
      description: `Delivery from the Trustees to ${charity} is delayed`,
      tone: 'muted',
    });
  }

  const nodes: Omit<TrackingTimelineNode, 'state' | 'defaultOpen'>[] = [
    {
      code: 'DON',
      date: donation.createdAt,
      title: 'Donation made',
      details: donationDetails,
    },
    {
      code: 'REM',
      date: remitted
        ? (donation.remittedAt ?? remittance?.receivedAt ?? donation.dueRemit)
        : donation.dueRemit,
      title: remitted ? 'Donation remitted' : 'Expected remittance',
      details: remittanceDetails,
    },
    {
      code: 'DLV',
      date: released
        ? (donation.releasedAt ?? settlement?.releasedAt ?? donation.dueRelease)
        : donation.dueRelease,
      title: released ? 'Donation delivered' : 'Expected delivery',
      details: deliveryDetails,
    },
  ];

  const currentIndex = nodes.findIndex(({ code }) => code === currentCode);
  return nodes.map((node, index) => ({
    ...node,
    state: index < currentIndex ? 'past' : index === currentIndex ? 'current' : 'future',
    defaultOpen: index === currentIndex,
  }));
}
