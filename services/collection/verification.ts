import { isAllowedDemoAmount } from '@/domain/demo';
import { DomainError } from '@/domain/errors';
import { CharityErrorCode } from '@/domain/errors/charity';
import { DonationErrorCode } from '@/domain/errors/donation';
import { MerchantErrorCode } from '@/domain/errors/merchant';
import { PartnershipErrorCode } from '@/domain/errors/partnership';
import { required } from '@/domain/utilities';
import type { Database } from '@/libraries/prisma';

export async function verifyPartnershipForAcknowledgement(client: Database, partnershipId: number) {
  const partnership = await client.partnership.findFirst({
    where: { id: partnershipId },
    select: {
      merchant: {
        select: {
          id: true,
          tag: true,
          acknowledgementFrequency: true,
          acknowledgementCount: true,
          partnerships: {
            select: {
              _count: {
                select: { acknowledgements: true },
              },
            },
          },
        },
      },
      campaign: { select: { tag: true, charity: { select: { tag: true } } } },
    },
  });
  if (partnership === null) throw new DomainError(PartnershipErrorCode.PARTNERSHIP_NOT_FOUND);
  const { merchant, campaign } = partnership;
  if (merchant.tag === null) throw new DomainError(MerchantErrorCode.MERCHANT_TAG_MISSING);
  if (campaign.tag === null) throw new DomainError(CharityErrorCode.CAMPAIGN_TAG_MISSING);
  if (campaign.charity.tag === null) throw new DomainError(CharityErrorCode.CHARITY_TAG_MISSING);
  // new object to remove null in type
  return {
    merchant: {
      id: merchant.id,
      tag: merchant.tag,
      acknowledgementFrequency: merchant.acknowledgementFrequency,
      acknowledgementCount: merchant.acknowledgementCount,
    },
    campaign: { tag: campaign.tag, charity: { tag: campaign.charity.tag } },
  };
}
export async function verifyPartnershipForDonationTaggingWithClient(
  client: Database,
  partnershipId: number,
  pointId: number,
) {
  const partnership = await client.partnership.findFirst({
    where: {
      id: partnershipId,
      merchant: { sites: { some: { points: { some: { id: pointId } } } } },
    },
    select: {
      merchant: {
        select: {
          slug: true,
          tag: true,
          remittanceDue: true,
          sites: {
            where: { points: { some: { id: pointId } } },
            take: 1,
            select: {
              tag: true,
              points: {
                where: { id: pointId },
                take: 1,
                select: { tag: true },
              },
            },
          },
        },
      },
      campaign: {
        select: {
          tag: true,
          charity: { select: { tag: true, settlementDue: true } },
        },
      },
      service: { select: { tag: true, tagVersion: true } },
    },
  });
  if (partnership === null) {
    const exists = await client.partnership.findUnique({
      where: { id: partnershipId },
      select: { id: true },
    });
    throw new DomainError(
      exists === null
        ? PartnershipErrorCode.PARTNERSHIP_NOT_FOUND
        : MerchantErrorCode.POINT_NOT_FOUND,
    );
  }
  const { merchant, campaign, service } = partnership;
  return {
    dues: {
      remittance: merchant.remittanceDue,
      settlement: campaign.charity.settlementDue,
    },
    tags: {
      service: service.tag, // DB enforced invariant
      campaign: required(campaign.tag, PartnershipErrorCode.CAMPAIGN_TAG_MISSING),
      charity: required(campaign.charity.tag, PartnershipErrorCode.CHARITY_TAG_MISSING),
      merchant: required(merchant.tag, PartnershipErrorCode.MERCHANT_TAG_MISSING),
      site: required(merchant.sites[0].tag, PartnershipErrorCode.SITE_TAG_MISSING),
      point: required(merchant.sites[0].points[0].tag, PartnershipErrorCode.POINT_TAG_MISSING),
      version: service.tagVersion, // DB enforced invariant
    },
    slug: required(merchant.slug, PartnershipErrorCode.MERCHANT_SLUG_MISSING),
  };
}

export async function verifyMerchantForRemittanceAdvice(client: Database, merchantId: number) {
  const merchant = await client.merchant.findFirst({
    where: { id: merchantId },
    select: {
      id: true,
      tag: true,
      remittanceDue: true,
      remittanceAdviceFrequency: true,
      remittanceAdviceCount: true,
    },
  });
  if (merchant === null) throw new DomainError(MerchantErrorCode.MERCHANT_ID_INVALID);
  if (merchant.tag === null) throw new DomainError(MerchantErrorCode.MERCHANT_TAG_MISSING);
  return merchant;
}

/**
 * Amounts must be positive integer minor units. A partnership and point that belong
 * to a demo journey also accept only the amounts that journey offers.
 */
export async function verifyDonationAmountWithClient(
  client: Database,
  data: { partnershipId: number; pointId: number; amount: number },
) {
  const { partnershipId, pointId, amount } = data;
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new DomainError(DonationErrorCode.INVALID_AMOUNT, { context: { amount } });
  }
  const journey = await client.demoJourney.findUnique({
    where: { partnershipId_pointId: { partnershipId, pointId } },
    select: { key: true, amounts: true },
  });
  if (journey !== null && !isAllowedDemoAmount(journey, amount)) {
    throw new DomainError(DonationErrorCode.INVALID_AMOUNT, {
      context: { amount, demoKey: journey.key },
    });
  }
}
