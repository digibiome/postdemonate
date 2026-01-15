import { DomainError, DomainErrorCode } from '@/domain/errors';
import { recordDomainFailure } from '@/system/telemetry';
import { ActionResult } from '@/domain/types';

export function required<T>(value: T | null | undefined, code: PropertyKey): T {
  if (value == null) throw new DomainError(code);
  return value;
}
type ErrorMapper<T> = (err: DomainError<DomainErrorCode>) => ActionResult<T>;

export function withDomainResult<T, A extends unknown[]>(
  fn: (...args: A) => Promise<ActionResult<T>>,
  mapError: ErrorMapper<T>,
) {
  return async (...args: A): Promise<ActionResult<T>> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof DomainError) return mapError(err);
      throw err; // infra / bugs must crash
    }
  };
}
export async function safelyNotify<R, C extends Record<string, unknown>>(
  fn: () => Promise<R>,
  context: C & { operation: string },
): Promise<R | undefined> {
  try {
    await fn();
  } catch (err) {
    if (err instanceof DomainError) {
      recordDomainFailure(err, context);
      return;
    }
    throw err;
  }
}
