import type { DomainError, DomainErrorCode } from '@/domain/errors';

type DomainFailureContext = {
  operation: string;
  userId?: string;
  donationTag?: string;
  remittanceId?: string;
  acknowledgementId?: string;
  metadata?: Record<string, unknown>;
};

export function recordDomainFailure<C extends Record<string, unknown>>(
  error: DomainError<DomainErrorCode>,
  context: C & { operation: string },
): void {
  // For now: dead simple
  console.warn('[DOMAIN_FAILURE]', {
    code: error.code,
    message: error.message,
    ...context,
  });
}
export function recordSystemFailure(error: unknown, context?: Record<string, any>) {
  console.error('[SYSTEM]', context, error);
}
