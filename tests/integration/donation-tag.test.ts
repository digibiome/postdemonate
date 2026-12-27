import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { composeDonationTag, publicDonationTag } from '@/domain/donation-tag';
import { privateCode } from '@/services/collection/private-code';

const donation = {
  partners: ['KUL', 'TLF', 'CAMP', 'MCG', 'S1', 'P1'],
  currency: 'MYR',
  amount: 8,
  createdAt: new Date('2027-03-01T00:00:00.000Z'),
  timezone: 'UTC',
  version: 1,
};
const visible = /^KUL-TLF-CAMP-MCG-S1-P1-MYR-0\.08-20270301-\d\d:0?0:0?0\.000-V1$/;

describe('donation tag', () => {
  beforeEach(() => {
    vi.stubEnv('BETTER_AUTH_SECRET', 'a-secret');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('holds a private code that public pages leave out', () => {
    const tag = composeDonationTag(donation, privateCode, true);
    expect(tag).toMatch(/\.000-K[0-9A-HJKMNP-TV-Z]{16}-V1$/);
    expect(publicDonationTag(tag)).toMatch(visible);
  });

  it('gives a repeated donation the same tag, and any other donation another code', () => {
    const tag = composeDonationTag(donation, privateCode);
    expect(composeDonationTag({ ...donation }, privateCode)).toBe(tag);

    const code = (value: string) => value.split('-').at(-2);
    const others = [
      { ...donation, amount: 100 },
      { ...donation, createdAt: new Date(donation.createdAt.getTime() + 1) },
      { ...donation, partners: [...donation.partners.slice(0, 5), 'P2'] },
    ].map((other) => code(composeDonationTag(other, privateCode)));
    expect(new Set([code(tag), ...others]).size).toBe(4);
  });

  it('cannot be worked out without the secret', () => {
    const tag = composeDonationTag(donation, privateCode);
    vi.stubEnv('BETTER_AUTH_SECRET', 'a-guess');
    expect(composeDonationTag(donation, privateCode)).not.toBe(tag);
  });

  it('can leave the amount out, and still tells two amounts apart', () => {
    const small = composeDonationTag(donation, privateCode, false);
    const large = composeDonationTag({ ...donation, amount: 500 }, privateCode, false);
    expect(small).toContain('-MYR-20270301-');
    expect(publicDonationTag(small)).toBe(publicDonationTag(large));
    expect(small).not.toBe(large);
  });

  it('leaves a tag from before the code existed as it is', () => {
    const old = 'KUL-TLF-CAMP-MCG-S1-P1-MYR-0.08-20261227-20:00:00.000-V1';
    expect(publicDonationTag(old)).toBe(old);
  });
});
