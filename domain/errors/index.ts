import type { AccountErrorCode } from '@/domain/errors/account';
import type { AcknowledgementErrorCode } from '@/domain/errors/acknowledgement';
import type { BankingErrorCode } from '@/domain/errors/banking';
import type { CharityErrorCode } from '@/domain/errors/charity';
import type { DonationErrorCode } from '@/domain/errors/donation';
import type { MerchantErrorCode } from '@/domain/errors/merchant';
import type { PartnershipErrorCode } from '@/domain/errors/partnership';
import type { TrackingErrorCode } from '@/domain/errors/tracking';

export type DomainErrorCode =
  | AccountErrorCode
  | AcknowledgementErrorCode
  | BankingErrorCode
  | CharityErrorCode
  | DonationErrorCode
  | MerchantErrorCode
  | PartnershipErrorCode
  | TrackingErrorCode;

/**
 * A rule refused the request. It carries only a code: the text that people see is chosen beside
 * the form, in `actions/`. `context` is for the log.
 */
export class DomainError extends Error {
  constructor(
    readonly code: DomainErrorCode,
    readonly context?: Record<string, unknown>,
  ) {
    super(code);
    this.name = 'DomainError';
  }
}
