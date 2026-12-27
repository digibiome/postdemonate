import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  countLedgerEntriesWithClient,
  getLedgerPageWithClient,
  getTrusteeAccountWithClient,
} from '@/services/ledger';
import { startDatabaseFixture } from '@/tests/integration/fixture';

describe.sequential('isolated trustee ledger', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let bankAccountId: number;

  // Distinct, descending timestamps so the merged order is deterministic.
  const seededMovements = [
    { type: 'CREDIT', amount: 100, at: '2027-01-01T00:00:05.000Z' },
    { type: 'DEBIT', amount: 200, at: '2027-01-01T00:00:04.000Z' },
    { type: 'CREDIT', amount: 300, at: '2027-01-01T00:00:03.000Z' },
    { type: 'DEBIT', amount: 400, at: '2027-01-01T00:00:02.000Z' },
    { type: 'CREDIT', amount: 500, at: '2027-01-01T00:00:01.000Z' },
  ];

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
    const { client } = fixture;
    const account = await getTrusteeAccountWithClient(client);
    expect(account?.tag).toBe('KULMBB');
    bankAccountId = account!.id;

    await client.credit.deleteMany({ where: { bankAccountId } });
    await client.debit.deleteMany({ where: { bankAccountId } });
    for (const { type, amount, at } of seededMovements) {
      const data = { bankAccountId, amount, createdAt: new Date(at) };
      if (type === 'CREDIT') await client.credit.create({ data });
      else await client.debit.create({ data });
    }
    // Newer than the rest, so it would take a place on the first page if it were listed.
    await client.credit.create({
      data: {
        bankAccountId,
        amount: 0,
        status: 'UNMATCHED',
        createdAt: new Date('2027-01-01T00:00:06.000Z'),
      },
    });
  });

  afterAll(async () => {
    await fixture?.dispose();
  });

  it('counts every credit and debit that moved money', async () => {
    expect(await countLedgerEntriesWithClient(fixture.client, bankAccountId)).toBe(
      seededMovements.length,
    );
  });

  it('returns merged credits and debits newest first across pages', async () => {
    const expected: [string, number][] = [
      ['CREDIT', 100],
      ['DEBIT', 200],
      ['CREDIT', 300],
      ['DEBIT', 400],
      ['CREDIT', 500],
    ];
    const collected: [string, number][] = [];
    for (const page of [1, 2, 3]) {
      const movements = await getLedgerPageWithClient(fixture.client, bankAccountId, page, 2);
      expect(movements.every(({ reconciliationTag }) => reconciliationTag === null)).toBe(true);
      collected.push(...movements.map(({ type, amount }): [string, number] => [type, amount]));
    }
    expect(collected).toEqual(expected);
  });

  it('bounds pages to the available movements', async () => {
    expect(await getLedgerPageWithClient(fixture.client, bankAccountId, 3, 2)).toHaveLength(1);
    expect(await getLedgerPageWithClient(fixture.client, bankAccountId, 4, 2)).toHaveLength(0);
  });
});
