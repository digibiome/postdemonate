import { appendFile } from 'node:fs/promises';
import { SystemError } from '@/system/errors';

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
  env: Record<string, string | undefined> = process.env,
): DeliveryMode {
  const variable = `${channel}_DELIVERY`;
  const requested = env[variable] || undefined;
  const production = env.NODE_ENV === 'production';

  if (requested !== undefined && requested !== 'live' && requested !== 'local') {
    throw new SystemError(`${variable} must be "live" or "local"`);
  }
  if (production && requested === 'local') {
    throw new SystemError(`${variable}=local is not allowed in production`);
  }
  return requested ?? (production ? 'live' : 'local');
}

/** Records a message on disk in place of sending it. */
export async function writeToOutbox(channel: DeliveryChannel, message: object) {
  const path = process.env[`${channel}_OUTBOX_PATH`] || `.${channel.toLowerCase()}-outbox.jsonl`;
  await appendFile(/* turbopackIgnore: true */ path, `${JSON.stringify(message)}\n`);
}
