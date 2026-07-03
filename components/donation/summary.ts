import { getDateTimeLocale } from '@/libraries/temporal';
import type { TrackingDonation } from '@/services/tracking/donation';
import type { DonationSummaryView } from './types';
import { displayName, reportLink } from './utilities';

function sentenceDate(date: Date, timezone: string) {
  return getDateTimeLocale(date, timezone).replace(', ', ' at ');
}

export function buildDonationSummaryView(
  donation: TrackingDonation,
  amount: string,
  timezone = donation.tracking[0]?.timezone ?? 'Asia/Kuala_Lumpur',
): DonationSummaryView {
  const merchant = displayName(donation.partnership.merchant.name, 'the Partner');
  const merchantSlug = donation.partnership.merchant.slug ?? 'partner';
  const campaign = displayName(donation.partnership.campaign.name, 'Campaign');
  const campaignSlug = donation.partnership.campaign.slug ?? 'books';
  const charity = displayName(donation.partnership.campaign.charity.name, 'the Charity');
  const charitySlug = donation.partnership.campaign.charity.slug ?? 'charity';
  const returnTo = `/donations/${encodeURIComponent(donation.tag)}/summary`;

  return {
    tag: donation.tag,
    amount,
    merchant,
    merchantHref: `/merchants/${encodeURIComponent(merchantSlug)}`,
    campaign,
    campaignHref: `/campaigns/${encodeURIComponent(campaignSlug)}`,
    charity,
    charityHref: `/charities/${encodeURIComponent(charitySlug)}`,
    hero: `/assets/campaigns/${campaignSlug}/hero.jpg`,
    created: getDateTimeLocale(donation.createdAt, timezone),
    createdSentence: sentenceDate(donation.createdAt, timezone),
    dueRemit: getDateTimeLocale(donation.dueRemit, timezone),
    dueRelease: getDateTimeLocale(donation.dueRelease, timezone),
    acknowledgementHref: reportLink('/ack', donation.acknowledgement.tag, donation.tag),
    timelineHref: `/donations/${encodeURIComponent(donation.tag)}#timeline-heading`,
    notificationHref: `/activate?redirect=${encodeURIComponent(returnTo)}&followTag=${encodeURIComponent(donation.tag)}`,
  };
}
