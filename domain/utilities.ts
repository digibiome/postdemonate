import { DomainError, type DomainErrorCode } from '@/domain/errors';

export function required<T>(value: T | null | undefined, code: DomainErrorCode): T {
  if (value == null) throw new DomainError(code);
  return value;
}
