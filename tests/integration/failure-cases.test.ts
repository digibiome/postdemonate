import { describe, expect, it } from 'vitest';
import { findFailureCase, listFailureCases } from '@/domain/failure-cases';
import { shareReceived } from '@/domain/redirect';

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0);

describe('sharing an underpayment', () => {
  it('gives every donation its part, and shares out exactly what arrived', () => {
    expect(shareReceived([2500, 2500, 2500], 5000)).toEqual([1667, 1667, 1666]);
    expect(shareReceived([100, 300], 200)).toEqual([50, 150]);
    expect(shareReceived([8, 8, 500], 1)).toEqual([0, 0, 1]);
    for (let received = 0; received <= 616; received += 1) {
      const amounts = [8, 8, 100, 500];
      const shares = shareReceived(amounts, received);
      expect(sum(shares)).toBe(received);
      expect(shares.every((share, index) => share >= 0 && share <= amounts[index])).toBe(true);
    }
  });

  it('has nothing to share without a payment or without donations', () => {
    expect(shareReceived([100, 200], 0)).toEqual([0, 0]);
    expect(shareReceived([], 0)).toEqual([]);
  });

  it.each([-1, 301])('refuses to share %d of 300', (received) => {
    expect(() => shareReceived([100, 200], received)).toThrow('Cannot share');
  });
});

describe('payment failure examples', () => {
  it('tells each case in steps that keep what happened before', () => {
    for (const { steps } of listFailureCases()) {
      expect(steps.length).toBeGreaterThan(1);
      const [first, last] = [steps[0], steps[steps.length - 1]];
      expect(last.history.length).toBeGreaterThan(first.history.length);
      expect(last.history.slice(0, 2)).toEqual(first.history.slice(0, 2));
    }
  });

  it('finds the three examples, and nothing else', () => {
    const keys = listFailureCases().map(({ key }) => key);
    expect(keys).toEqual(['total-failure', 'underpayment-timeout', 'redirect']);
    expect(findFailureCase('redirect')?.title).toBe('After a redirect');
    expect(findFailureCase('nope')).toBeNull();
    expect(findFailureCase('toString')).toBeNull();
  });
});
