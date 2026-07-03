import { DonationStatus } from '@/database/resources/enums';
import type { TrackingDonation } from '@/services/tracking/donation';
import type { TrackingStatusView } from './types';
import { displayName } from './utilities';

function trackingDate(date: Date, timezone: string) {
  return new Intl.DateTimeFormat('en-MY', {
    timeZone: timezone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function selectTrackingStatus(
  donation: TrackingDonation,
  timezone = 'Asia/Kuala_Lumpur',
): TrackingStatusView {
  const partner = displayName(donation.partnership.merchant.name, 'the Partner');
  const charity = displayName(donation.partnership.campaign.charity.name, 'the Charity');
  const dueRemit = trackingDate(donation.dueRemit, timezone);
  const dueRelease = trackingDate(donation.dueRelease, timezone);

  switch (donation.status) {
    case DonationStatus.ACKNOWLEDGED:
      return {
        label: 'Acknowledged',
        tone: 'brand',
        role: 'partner',
        description: `This donation has been acknowledged by ${partner}. A remittance request will be issued by ${dueRemit} for donation remittance to the Trustees`,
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
