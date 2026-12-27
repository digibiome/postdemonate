import { describe, expect, it } from 'vitest';
import {
  MAX_MATCH_ATTEMPTS,
  splitFailedEntries,
} from '@/services/banking/reconciliation/utilities';

describe('splitFailedEntries', () => {
  it('retries failed entries until the fifth attempt', () => {
    const entriesById = new Map([
      [1, { matchAttemptCount: 0 }],
      [2, { matchAttemptCount: 3 }],
      [3, { matchAttemptCount: 4 }],
    ]);

    const [terminalUnmatched, retried] = splitFailedEntries([1, 2, 3], entriesById);

    expect(terminalUnmatched).toEqual(new Set([3]));
    expect(retried).toEqual([
      [1, 1],
      [2, 4],
    ]);
    expect(MAX_MATCH_ATTEMPTS).toBe(5);
  });
});
