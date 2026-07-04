import type { DomainError, DomainErrorCode } from '@/domain/errors';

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
export function recordSystemFailure(error: unknown, context?: Record<string, unknown>) {
  console.error('[SYSTEM]', context, error);
}
