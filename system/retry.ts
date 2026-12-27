import { setTimeout as wait } from 'node:timers/promises';
import { DomainError } from '@/domain/errors';
import { SystemError } from '@/system/errors';
import { isPrismaMistake } from '@/system/guards/prisma';

const FIRST_WAIT_MS = 100;

/** Refusals, wrong settings and wrong queries end the same way however often they are tried. */
function cannotSucceed(error: unknown) {
  return error instanceof DomainError || error instanceof SystemError || isPrismaMistake(error);
}

/** Tries up to `attempts` times, waiting twice as long before each new try. */
export async function retry<T>(operation: () => Promise<T>, attempts: number): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= attempts || cannotSucceed(error)) throw error;
      await wait(FIRST_WAIT_MS * 2 ** (attempt - 1));
    }
  }
}
