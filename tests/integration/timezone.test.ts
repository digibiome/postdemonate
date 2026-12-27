import { expect, it } from 'vitest';
import { parseTimezone } from '@/domain/timezone';

it('keeps known time zones and replaces anything else with the default', () => {
  expect(parseTimezone('UTC')).toBe('UTC');
  expect(parseTimezone('Europe/London')).toBe('Europe/London');
  for (const value of ['nope', '', null, undefined, new File([], 'zone')]) {
    expect(parseTimezone(value)).toBe('Asia/Kuala_Lumpur');
  }
});
