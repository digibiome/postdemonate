import { DonationStatus } from '@/database/resources/enums';
import { getDateLocale } from '@/libraries/temporal';
import type { TrackingDonation } from '@/services/tracking/donation';
import { displayName } from '../utilities';
import type { TrackingRole, TrackingStatusTone } from './types';

export function trackingRole(status: TrackingDonation['status']): TrackingRole {
  switch (status) {
    case DonationStatus.ACKNOWLEDGED:
    case DonationStatus.ISSUED:
    case DonationStatus.DELAYED:
      return 'partner';
    case DonationStatus.REMITTED:
    case DonationStatus.SCHEDULED:
    case DonationStatus.PENDING:
      return 'trustee';
    case DonationStatus.RELEASED:
      return 'charity';
  }
}

export function statusView(
  donation: TrackingDonation,
  timezone = donation.tracking[0]?.timezone ?? 'Asia/Kuala_Lumpur',
) {
  const partner = displayName(donation.partnership.merchant.name, 'the Partner');
  const charity = displayName(donation.partnership.campaign.charity.name, 'the Charity');
  const dueRemit = getDateLocale(donation.dueRemit, timezone);
  const dueRelease = getDateLocale(donation.dueRelease, timezone);

  const content: Record<
    DonationStatus,
    { label: string; tone: TrackingStatusTone; description: string }
  > = {
    [DonationStatus.ACKNOWLEDGED]: {
      label: 'Acknowledged',
      tone: 'brand',
      description: `This donation has been acknowledged by ${partner}. A remittance request will be issued by ${dueRemit} for donation remittance to the Trustees`,
    },
    [DonationStatus.ISSUED]: {
      label: 'Issued',
      tone: 'warning',
      description: `This donation has been issued in a remittance advice for ${partner} to remit the donation to the Trustees by ${dueRemit}`,
    },
    [DonationStatus.DELAYED]: {
      label: 'Notified',
      tone: 'warning',
      description: `This donation has been delayed by ${partner}. A reminder for remittance has been sent`,
    },
    [DonationStatus.REMITTED]: {
      label: 'Remitted',
      tone: 'brand',
      description: `This donation has been remitted to the Trustees. A payment advice will be scheduled by ${dueRelease} for the Trustees`,
    },
    [DonationStatus.SCHEDULED]: {
      label: 'Scheduled',
      tone: 'brand',
      description: `This donation has been scheduled to be delivered by ${dueRelease} to ${charity}`,
    },
    [DonationStatus.PENDING]: {
      label: 'Notified',
      tone: 'warning',
      description: `Delivery of this donation by the Trustees to ${charity} has been delayed. A follow-up notification has been sent`,
    },
    [DonationStatus.RELEASED]: {
      label: 'Released',
      tone: 'brand',
      description: `This donation has been delivered to ${charity}`,
    },
  };

  return content[donation.status];
}
