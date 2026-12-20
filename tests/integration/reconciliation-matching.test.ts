import { describe, expect, it } from 'vitest';
import { matchEntriesToAdvices } from '@/services/banking/reconciliation/utilities';
import type { Advice } from '@/services/banking/types';

const remittanceRegex = /REM-[A-Za-z0-9]{1,6}-[A-Za-z0-9]{1,6}-\d{7,12}-V0/;
const settlementRegex = /ADV-[A-Za-z0-9]{1,6}-[A-Za-z0-9]{1,6}-\d{7,12}-V\d+/;

function advice(tag: string, balance: number): Advice {
  return { tag, amount: balance, balance, dueBy: new Date('2028-01-02T00:00:00.000Z') };
}

function entry(id: number, amount: number, detailOne: string, createdAt = new Date('2028-01-01T00:00:00.000Z')) {
  return { id, amount, detailOne, detailTwo: null, createdAt };
}

describe('matchEntriesToAdvices', () => {
  it('rejects a credit that exceeds the remittance balance', () => {
    const remittanceTag = 'REM-KUL-MCG-7200001-V0';
    const [matched, unmatched, advices] = matchEntriesToAdvices(
      [entry(1, 15_000, remittanceTag)],
      [advice(remittanceTag, 10_000)],
      remittanceRegex,
    );

    expect(matched.size).toBe(0);
    expect(unmatched).toEqual(new Set([1]));
    expect(advices.get(remittanceTag)?.balance).toBe(10_000);
  });

  it('accepts partial credits that sum to the remittance balance', () => {
    const remittanceTag = 'REM-KUL-MCG-7200001-V0';
    const [matched, unmatched, advices] = matchEntriesToAdvices(
      [
        entry(1, 6_000, remittanceTag, new Date('2028-01-01T00:00:00.000Z')),
        entry(2, 4_000, remittanceTag, new Date('2028-01-01T00:01:00.000Z')),
      ],
      [advice(remittanceTag, 10_000)],
      remittanceRegex,
    );

    expect(matched).toEqual(
      new Map([
        [1, remittanceTag],
        [2, remittanceTag],
      ]),
    );
    expect(unmatched.size).toBe(0);
    expect(advices.get(remittanceTag)?.balance).toBe(0);
  });

  it('rejects a later credit when the remaining balance is insufficient', () => {
    const remittanceTag = 'REM-KUL-MCG-7200001-V0';
    const [matched, unmatched, advices] = matchEntriesToAdvices(
      [
        entry(1, 6_000, remittanceTag, new Date('2028-01-01T00:00:00.000Z')),
        entry(2, 5_000, remittanceTag, new Date('2028-01-01T00:01:00.000Z')),
      ],
      [advice(remittanceTag, 10_000)],
      remittanceRegex,
    );

    expect(matched).toEqual(new Map([[1, remittanceTag]]));
    expect(unmatched).toEqual(new Set([2]));
    expect(advices.get(remittanceTag)?.balance).toBe(4_000);
  });

  it('rejects a debit that exceeds the settlement balance', () => {
    const settlementTag = 'ADV-KUL-TLF-7200001-V0';
    const [matched, unmatched, advices] = matchEntriesToAdvices(
      [entry(1, 10_000, settlementTag)],
      [advice(settlementTag, 7_000)],
      settlementRegex,
    );

    expect(matched.size).toBe(0);
    expect(unmatched).toEqual(new Set([1]));
    expect(advices.get(settlementTag)?.balance).toBe(7_000);
  });

  it('accepts partial debits that sum to the settlement balance', () => {
    const settlementTag = 'ADV-KUL-TLF-7200001-V0';
    const [matched, unmatched, advices] = matchEntriesToAdvices(
      [
        entry(1, 4_000, settlementTag, new Date('2028-01-01T00:00:00.000Z')),
        entry(2, 3_000, settlementTag, new Date('2028-01-01T00:01:00.000Z')),
      ],
      [advice(settlementTag, 7_000)],
      settlementRegex,
    );

    expect(matched).toEqual(
      new Map([
        [1, settlementTag],
        [2, settlementTag],
      ]),
    );
    expect(unmatched.size).toBe(0);
    expect(advices.get(settlementTag)?.balance).toBe(0);
  });
});
