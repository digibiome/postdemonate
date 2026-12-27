import { createHmac } from 'node:crypto';
import { requireSetting } from '@/system/settings';

/** Digits and capitals without I, L, O and U, which are easy to misread. */
const CHARACTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/**
 * The code in a donation's tag that keeps others from guessing it: 16 characters, or 80 bits. It is
 * worked out from the donation and the server's secret, so repeating a donation gives the same one.
 * Tags are stored, so changing the secret does not break existing links.
 */
export function privateCode(donation: string) {
  const digest = createHmac('sha256', requireSetting('BETTER_AUTH_SECRET'))
    .update(`donation-tag:${donation}`)
    .digest();
  // 256 is a multiple of 32, so every character is equally likely.
  return [...digest.subarray(0, 16)].map((byte) => CHARACTERS[byte % CHARACTERS.length]).join('');
}
