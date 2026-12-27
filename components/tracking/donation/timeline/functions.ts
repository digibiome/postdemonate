import { reportLink } from '@/components/reports/address';
import { statusRules } from '@/domain/donation-status';
import { donationTimezone } from '@/domain/timezone';
import { getTimeLocale } from '@/libraries/temporal';
import type { TrackingDonation } from '@/services/tracking/donation';
import { displayName } from '../utilities';
import type { TrackingTimelineDetail, TrackingTimelineNode } from './types';

export function timelineNodes(donation: TrackingDonation): TrackingTimelineNode[] {
  const timezone = donationTimezone(donation);
  const { stage: currentCode, remitted } = statusRules(donation.status);
  const partner = displayName(donation.partnership.merchant.name, 'the Partner');
  const charity = displayName(donation.partnership.campaign.charity.name, 'the Charity');
  const site = displayName(donation.point.site.name, partner);
  const remittance = donation.acknowledgement.remittance;
  const settlement = donation.settlement;
  const latestSupplementary = remittance?.remittanceSupplementaries.at(-1);
  const incomingReconciliation = remittance?.creditReconciliations.at(-1)?.reconciliation;
  const outgoingReconciliation = settlement?.debitReconciliations.at(-1)?.reconciliation;
  const released = donation.status === 'RELEASED';

  const donationDetails: TrackingTimelineDetail[] = [
    {
      description:
        donation.status === 'ACKNOWLEDGED'
          ? `Donation made at ${site}`
          : `Transaction was confirmed at ${site}`,
      link: {
        label: 'Acknowledgement report',
        href: reportLink('/ack', donation.acknowledgement.tag, donation.tag),
      },
    },
  ];

  if (remittance?.tag && remittance.issuedAt) {
    donationDetails.push({
      description: `At ${getTimeLocale(remittance.issuedAt, timezone)}, ${partner} was informed about the remittance due to Trustee account`,
      link: {
        label: 'Remittance advice',
        href: reportLink('/rem', remittance.tag, donation.tag),
      },
      tone: 'muted',
    });
  }

  if (latestSupplementary) {
    donationDetails.push({
      description: `At ${getTimeLocale(latestSupplementary.createdAt, timezone)}, ${partner} was reminded about the due remittance`,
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
      description: `At ${getTimeLocale(settlement.createdAt, timezone)}, ${charity} was informed about the remittance due to Trustee account`,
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
  } else if (donation.status === 'PENDING') {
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
