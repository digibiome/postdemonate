import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startDatabaseFixture } from '@/tests/integration/fixture';

describe.sequential('isolated trustee ledger', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let bankAccountId: number;

  // Distinct, descending timestamps so the merged order is deterministic.
  const seededMovements = [
    { table: 'Credit', amount: 100, at: '2027-01-01T00:00:05.000Z' },
    { table: 'Debit', amount: 200, at: '2027-01-01T00:00:04.000Z' },
    { table: 'Credit', amount: 300, at: '2027-01-01T00:00:03.000Z' },
    { table: 'Debit', amount: 400, at: '2027-01-01T00:00:02.000Z' },
    { table: 'Credit', amount: 500, at: '2027-01-01T00:00:01.000Z' },
  ];

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
    const account = await fixture.rpc<{ id: number; tag: string; balance: number }>({
      action: 'ledgerAccount',
    });
    if (!account.body.ok) throw new Error(account.body.error);
    expect(account.body.result.tag).toBe('KULMBB');
    bankAccountId = account.body.result.id;

    await fixture.run('DELETE FROM Credit WHERE bankAccountId = ?', [bankAccountId]);
    await fixture.run('DELETE FROM Debit WHERE bankAccountId = ?', [bankAccountId]);
    for (const movement of seededMovements) {
      await fixture.run(
        `INSERT INTO ${movement.table} (bankAccountId, amount, status, createdAt, updatedAt)
         VALUES (?, ?, 'UNRECONCILED', ?, ?)`,
        [bankAccountId, movement.amount, movement.at, movement.at],
      );
    }
    // Newer than the rest, so it would take a place on the first page if it were listed.
    await fixture.run(
      `INSERT INTO Credit (bankAccountId, amount, status, createdAt, updatedAt)
       VALUES (?, 0, 'UNMATCHED', ?, ?)`,
      [bankAccountId, '2027-01-01T00:00:06.000Z', '2027-01-01T00:00:06.000Z'],
    );
  });

  afterAll(async () => {
    await fixture?.dispose();
  });

  it('counts every credit and debit that moved money', async () => {
    const total = await fixture.rpc<number>({ action: 'ledgerCount', bankAccountId });
    if (!total.body.ok) throw new Error(total.body.error);
    expect(total.body.result).toBe(seededMovements.length);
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
      const result = await fixture.rpc<
        Array<{ type: string; amount: number; reconciliationTag: string | null }>
      >({ action: 'ledgerPage', bankAccountId, page, pageSize: 2 });
      if (!result.body.ok) throw new Error(result.body.error);
      expect(result.body.result.every((movement) => movement.reconciliationTag === null)).toBe(true);
      collected.push(
        ...result.body.result.map(
          (movement) => [movement.type, movement.amount] as [string, number],
        ),
      );
    }
    expect(collected).toEqual(expected);
  });

  it('bounds pages to the available movements', async () => {
    const lastPage = await fixture.rpc<Array<unknown>>({
      action: 'ledgerPage',
      bankAccountId,
      page: 3,
      pageSize: 2,
    });
    if (!lastPage.body.ok) throw new Error(lastPage.body.error);
    expect(lastPage.body.result).toHaveLength(1);

    const beyondLast = await fixture.rpc<Array<unknown>>({
      action: 'ledgerPage',
      bankAccountId,
      page: 4,
      pageSize: 2,
    });
    if (!beyondLast.body.ok) throw new Error(beyondLast.body.error);
    expect(beyondLast.body.result).toHaveLength(0);
  });
});
