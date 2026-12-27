import type { ActionFailure } from '@/actions/result';
import { DomainError, type DomainErrorCode } from '@/domain/errors';

type ErrorTexts = Partial<Record<DomainErrorCode, { message: string; field?: string }>>;

/**
 * Turns a refusal into the text that the form shows. Without a text for its code, and for any
 * other error, it throws the error again unless `fallback` says what to show for a refusal.
 */
export function describeRefusal(
  error: unknown,
  texts: ErrorTexts,
  fallback?: string,
): ActionFailure {
  if (!(error instanceof DomainError)) throw error;
  const text = texts[error.code] ?? (fallback === undefined ? undefined : { message: fallback });
  if (text === undefined) throw error;
  return { ok: false, errorCode: error.code, ...text };
}
