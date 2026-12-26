import { DomainError, DomainErrorCode } from '@/domain/errors';

export enum PartnershipErrorCode {
  PARTNERSHIP_NOT_FOUND = 'PARTNERSHIP_NOT_FOUND',
  CAMPAIGN_TAG_MISSING = 'PARTNERSHIP_CAMPAIGN_TAG_MISSING',
  CHARITY_TAG_MISSING = 'PARTNERSHIP_CHARITY_TAG_MISSING',
  MERCHANT_TAG_MISSING = 'PARTNERSHIP_MERCHANT_TAG_MISSING',
  MERCHANT_SLUG_MISSING = 'PARTNERSHIP_MERCHANT_SLUG_MISSING', // for demo
  SITE_TAG_MISSING = 'PARTNERSHIP_SITE_TAG_MISSING',
  POINT_TAG_MISSING = 'PARTNERSHIP_POINT_TAG_MISSING',
  SERVICE_TAG_MISSING = 'PARTNERSHIP_SERVICE_TAG_MISSING',
}
export function mapPartnershipError(error: DomainError<DomainErrorCode>): string {
  switch (error.code) {
    case PartnershipErrorCode.SERVICE_TAG_MISSING:
      return 'Service tag is missing for this partnership.';
    case PartnershipErrorCode.CHARITY_TAG_MISSING:
      return 'Charity tag is missing for this partnership.';
    case PartnershipErrorCode.MERCHANT_TAG_MISSING:
      return 'Merchant tag is missing for this partnership.';
    case PartnershipErrorCode.MERCHANT_SLUG_MISSING:
      return 'Merchant slug is missing for this partnership.';
    default:
      return 'An unexpected partnership error occurred.';
  }
}
