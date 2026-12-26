import { appendFile } from 'node:fs/promises';
import { SystemError } from '@/system/errors';

export type DeliveryMode = 'live' | 'local';

/**
 * Decides whether browser notifications reach real devices.
 *
 * - Production always delivers for real; asking for `local` there is an error.
 * - Anywhere else, real delivery has to be requested with `PUSH_DELIVERY=live`.
 * - An unknown value is an error, so a typo never selects a provider.
 */
export function resolveDeliveryMode(
  env: Record<string, string | undefined> = process.env,
): DeliveryMode {
  const requested = env.PUSH_DELIVERY || undefined;
  const production = env.NODE_ENV === 'production';

  if (requested !== undefined && requested !== 'live' && requested !== 'local') {
    throw new SystemError('PUSH_DELIVERY must be "live" or "local"');
  }
  if (production && requested === 'local') {
    throw new SystemError('PUSH_DELIVERY=local is not allowed in production');
  }
  return requested ?? (production ? 'live' : 'local');
}

const DEFAULT_OUTBOX_PATH = '.push-outbox.jsonl';

/** Records a message on disk in place of sending it. */
export async function writeToOutbox(message: object) {
  const path = process.env.PUSH_OUTBOX_PATH || DEFAULT_OUTBOX_PATH;
  await appendFile(/* turbopackIgnore: true */ path, `${JSON.stringify(message)}\n`);
}
