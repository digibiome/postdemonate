import type { Currency } from '@/database/resources/enums';

/** What someone asks for when they donate. */
export type DonationRequest = {
  partnershipId: number;
  pointId: number;
  currency?: Currency;
  amount: number;
  timezone?: string;
  timestamp?: Date;
};

export type DonateResponse = { tag: string; slug: string; acknowledgementTag: string };

/**
 * What one job may bill a merchant for, and how. Remittances that turn out to have no donations
 * stay closed. One that owes money is issued as it is. Several are replaced by
 * `supersedingRemittance`, which is issued instead of them.
 *
 * Amounts are not part of the plan: it is made while the current period can still receive
 * donations. Verification compares them with the donations themselves.
 */
export type RemittanceIssuancePlanData = {
  merchantId: number;
  scheduledJobId: string;
  issuedAt: string;
  sourceRemittanceTags: string[];
  supersedingRemittance: { tag: string; dueBy: string };
};
