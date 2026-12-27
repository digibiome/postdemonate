import { appendFile } from 'node:fs/promises';
import { SystemError } from '@/system/errors';
import { readSetting } from '@/system/settings';

export type DeliveryMode = 'live' | 'local';
export type DeliveryChannel = 'PUSH' | 'EMAIL';

/**
 * Decides whether a channel's messages reach real people.
 *
 * - Production always delivers for real; asking for `local` there is an error.
 * - Anywhere else, real delivery has to be requested with `PUSH_DELIVERY=live` or `EMAIL_DELIVERY=live`.
 * - An unknown value is an error, so a typo never selects a provider.
 */
export function resolveDeliveryMode(
  channel: DeliveryChannel,
  env?: Record<string, string | undefined>,
): DeliveryMode {
  const variable = `${channel}_DELIVERY` as const;
  const requested = readSetting(variable, env);
  const production = readSetting('NODE_ENV', env) === 'production';

  if (production && requested === 'local') {
    throw new SystemError(`${variable}=local is not allowed in production`);
  }
  return requested ?? (production ? 'live' : 'local');
}

/** Records a message on disk in place of sending it. */
export async function writeToOutbox(channel: DeliveryChannel, message: object) {
  const path = readSetting(`${channel}_OUTBOX_PATH`) ?? `.${channel.toLowerCase()}-outbox.jsonl`;
  await appendFile(/* turbopackIgnore: true */ path, `${JSON.stringify(message)}\n`);
}
