import { z } from 'zod';

/** The server posts to these addresses, so only the browsers' own push services are allowed. */
export const PUSH_HOSTS = [
  'fcm.googleapis.com',
  // Chromium builds other than stable Chrome subscribe through this Google host.
  'jmt17.google.com',
  'updates.push.services.mozilla.com',
  'push.apple.com',
  'notify.windows.com',
];

function isPushServiceUrl(value: string) {
  if (!URL.canParse(value)) return false;
  const { protocol, hostname, port, username } = new URL(value);
  return (
    protocol === 'https:' &&
    port === '' &&
    username === '' &&
    PUSH_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`))
  );
}

export const PushSubscriptionSchema = z
  .object({
    endpoint: z.string().max(2048).refine(isPushServiceUrl),
    keys: z.object({
      p256dh: z.string().regex(/^[\w-]{87}=?$/),
      auth: z.string().regex(/^[\w-]{22}={0,2}$/),
    }),
  })
  .transform(({ endpoint, keys }) => ({ endpoint, ...keys }));

export function parsePushSubscription(value: unknown) {
  if (typeof value !== 'string') return undefined;
  try {
    return PushSubscriptionSchema.safeParse(JSON.parse(value)).data;
  } catch {
    return undefined;
  }
}
