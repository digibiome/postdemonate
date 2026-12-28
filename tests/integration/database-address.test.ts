import { describe, expect, it } from 'vitest';
import { withCheckedCertificate } from '@/libraries/prisma';

const address = 'postgresql://user:p%40ss@db.example.test/postdonate';

describe('database address', () => {
  it.each(['prefer', 'require', 'verify-ca'])('checks the certificate in full for %s', (mode) => {
    expect(withCheckedCertificate(`${address}?sslmode=${mode}`)).toBe(
      `${address}?sslmode=verify-full`,
    );
    expect(withCheckedCertificate(`${address}?a=1&sslmode=${mode}&channel_binding=require`)).toBe(
      `${address}?a=1&sslmode=verify-full&channel_binding=require`,
    );
  });

  it.each(['', '?sslmode=disable', '?sslmode=no-verify', '?sslmode=verify-full'])(
    'leaves an address ending in "%s" as it is',
    (end) => {
      expect(withCheckedCertificate(address + end)).toBe(address + end);
    },
  );
});
