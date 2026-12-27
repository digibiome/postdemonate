import { describe, expect, it } from 'vitest';
import { browserName, parseBrowserName } from '@/domain/browser';

const webkit = 'AppleWebKit/605.1.15 (KHTML, like Gecko)';
const chrome = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0';
const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';

describe('browser names', () => {
  it.each([
    [`${mac} ${webkit} Version/18.0 Safari/605.1.15`, 0, 'Safari on Mac'],
    [`${mac} ${webkit} Version/18.0 Safari/605.1.15`, 5, 'Safari on iPad'],
    [`${mac} ${chrome} Safari/537.36`, 0, 'Chrome on Mac'],
    [`Mozilla/5.0 (Windows NT 10.0) ${chrome} Safari/537.36 Edg/140.0`, 0, 'Edge on Windows'],
    [`Mozilla/5.0 (Linux; Android 10; K) ${chrome} Mobile Safari/537.36`, 5, 'Chrome on Android'],
    [
      'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0',
      0,
      'Firefox on Linux',
    ],
    // Opened from the Home Screen, where the user agent has no "Safari".
    [
      `Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) ${webkit} Mobile/15E148`,
      5,
      'Safari on iPhone',
    ],
    ['something else', 0, 'Browser'],
  ])('reads %s', (userAgent, touchPoints, name) => {
    expect(browserName(userAgent, touchPoints)).toBe(name);
  });

  it('limits names sent by the page', () => {
    expect(parseBrowserName('x'.repeat(500))).toHaveLength(40);
    expect(parseBrowserName('  ')).toBeUndefined();
    expect(parseBrowserName(null)).toBeUndefined();
  });
});
