import type { DonationStatus } from '@/domain/donation-status';
import { donationTimezone } from '@/domain/timezone';
import { getDateLocale } from '@/libraries/temporal';
import type { TrackingDonation } from '@/services/tracking/donation';
import { displayName } from '../utilities';

type StatusTone = 'brand' | 'warning';

export function statusView(donation: TrackingDonation) {
  const timezone = donationTimezone(donation);
  const partner = displayName(donation.partnership.merchant.name, 'the Partner');
  const charity = displayName(donation.partnership.campaign.charity.name, 'the Charity');
  const dueRemit = getDateLocale(donation.dueRemit, timezone);
  const dueRelease = getDateLocale(donation.dueRelease, timezone);

  const content: Record<DonationStatus, { label: string; tone: StatusTone; description: string }> =
    {
      ACKNOWLEDGED: {
        label: 'Acknowledged',
        tone: 'brand',
        description: `This donation has been acknowledged by ${partner}. A remittance request will be issued by ${dueRemit} for donation remittance to the Trustees`,
      },
      ISSUED: {
        label: 'Issued',
        tone: 'warning',
        description: `This donation has been issued in a remittance advice for ${partner} to remit the donation to the Trustees by ${dueRemit}`,
      },
      DELAYED: {
        label: 'Notified',
        tone: 'warning',
        description: `This donation has been delayed by ${partner}. A reminder for remittance has been sent`,
      },
      REMITTED: {
        label: 'Remitted',
        tone: 'brand',
        description: `This donation has been remitted to the Trustees. A payment advice will be scheduled by ${dueRelease} for the Trustees`,
      },
      SCHEDULED: {
        label: 'Scheduled',
        tone: 'brand',
        description: `This donation has been scheduled to be delivered by ${dueRelease} to ${charity}`,
      },
      PENDING: {
        label: 'Notified',
        tone: 'warning',
        description: `Delivery of this donation by the Trustees to ${charity} has been delayed. A follow-up notification has been sent`,
      },
      RELEASED: {
        label: 'Released',
        tone: 'brand',
        description: `This donation has been delivered to ${charity}`,
      },
    };

  return content[donation.status];
}
