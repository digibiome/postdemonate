import { DomainError } from '@/domain/errors';
import { CharityErrorCode } from '@/domain/errors/charity';
import { MerchantErrorCode } from '@/domain/errors/merchant';
import { PartnershipErrorCode } from '@/domain/errors/partnership';
import { required } from '@/domain/utilities';
import { reconcileMerchantAcknowledgementCount } from '@/services/collection/reconciliation';
import { prisma } from '@/libraries/prisma';
import { PartnershipToSchedule } from '@/repositories/types';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';

export async function verifyPartnershipForAcknowledgement(
  tx: TransactionClient,
  partnershipId: number,
) {
  const partnership = await tx.partnership.findFirst({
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
  const reconciledAcknowledgementCount = await reconcileMerchantAcknowledgementCount(
    tx,
    merchant.id,
    merchant.acknowledgementCount,
  );
  // new object to remove null in type
  return {
    merchant: {
      id: merchant.id,
      tag: merchant.tag,
      acknowledgementFrequency: merchant.acknowledgementFrequency,
      acknowledgementCount: reconciledAcknowledgementCount,
    },
    campaign: { tag: campaign.tag, charity: { tag: campaign.charity.tag } },
  };
}
export async function verifyPartnershipForDonationTaggingWithClient(
  tx: TransactionClient,
  partnershipId: number,
  pointId: number,
) {
  const partnership = await tx.partnership.findFirst({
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
    const exists = await tx.partnership.findUnique({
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

export async function verifyPartnershipForDonationTagging(partnershipId: number, pointId: number) {
  return await verifyPartnershipForDonationTaggingWithClient(prisma, partnershipId, pointId);
}
export function verifySchedulablePartnership(partnership: PartnershipToSchedule) {
  if (!partnership.service?.tag) {
    throw new DomainError(PartnershipErrorCode.SERVICE_TAG_MISSING, {
      context: {
        partnershipId: partnership.id,
        entity: 'service',
      },
      severity: 'ERROR',
      retryable: false,
    });
  }

  if (!partnership.campaign?.charity?.tag) {
    throw new DomainError(PartnershipErrorCode.CHARITY_TAG_MISSING, {
      context: {
        partnershipId: partnership.id,
        entity: 'charity',
      },
      severity: 'ERROR',
      retryable: false,
    });
  }

  if (!partnership.merchant?.tag) {
    throw new DomainError(PartnershipErrorCode.MERCHANT_TAG_MISSING, {
      context: {
        partnershipId: partnership.id,
        entity: 'merchant',
      },
      severity: 'ERROR',
      retryable: false,
    });
  }
  return partnership;
}
