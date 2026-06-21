import { AcknowledgementErrorCode } from '@/domain/errors/acknowledgement';
import { ActivationErrorCode } from '@/domain/errors/activation';
import { CharityErrorCode } from '@/domain/errors/charity';
import { DonationErrorCode } from '@/domain/errors/donation';
import { MerchantErrorCode } from '@/domain/errors/merchant';
import { PartnershipErrorCode } from '@/domain/errors/partnership';
import { RemittanceErrorCode } from '@/domain/errors/remittance';
import { TrackingErrorCode } from '@/domain/errors/tracking';

export type DomainErrorCode =
  | ActivationErrorCode
  | RemittanceErrorCode
  | AcknowledgementErrorCode
  | DonationErrorCode
  | PartnershipErrorCode
  | MerchantErrorCode
  | CharityErrorCode
  | TrackingErrorCode;

export class DomainError<C extends PropertyKey> extends Error {
  readonly code: C;
  readonly context?: Record<string, unknown>;
  readonly severity: 'WARN' | 'ERROR' | 'FATAL';
  readonly retryable: boolean;

  constructor(
    code: C,
    options?: {
      message?: string;
      context?: Record<string, unknown>;
      severity?: 'WARN' | 'ERROR' | 'FATAL';
      retryable?: boolean;
    },
  ) {
    super(options?.message ?? String(code));

    this.code = code;
    this.context = options?.context;
    this.severity = options?.severity ?? 'ERROR';
    this.retryable = options?.retryable ?? false;
  }
}
