import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createManualJob, finishManualJob } from '@/system/operator/manual';
import { startDatabaseFixture } from '@/tests/integration/fixture';

describe.sequential('trustee account balance', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
  });

  afterAll(async () => {
    await fixture?.dispose();
  });

  it('counts a payment once, however often matching it is retried', async () => {
    const { client } = fixture;
    const { id: bankAccountId, balance: opening } = await client.bankAccount.findFirstOrThrow();
    const { id: merchantId } = await client.merchant.findFirstOrThrow({
      where: { partnerships: { some: {} } },
    });
    const closingAfter = async (day: number) => {
      const now = new Date(Date.UTC(2035, 0, day, 5));
      await finishManualJob(
        client,
        await createManualJob(client, { type: 'reconcile-trustee', bankAccountId }, now),
      );
      const account = await client.bankAccount.findUniqueOrThrow({ where: { id: bankAccountId } });
      return account.balance - opening;
    };

    // Neither has a remittance or settlement to match yet.
    const tag = 'REM-KUL-LATE-7500001-V0';
    const createdAt = new Date('2035-01-01T00:00:00.000Z');
    await client.credit.create({
      data: { bankAccountId, amount: 1_000, detailOne: tag, createdAt },
    });
    await client.debit.create({
      data: { bankAccountId, amount: 300, detailOne: 'NO REFERENCE', createdAt },
    });
    expect(await closingAfter(1)).toBe(700);
    expect(await closingAfter(2)).toBe(700);

    await client.credit.create({
      data: { bankAccountId, amount: 50, detailOne: 'NO REFERENCE', createdAt },
    });
    expect(await closingAfter(3)).toBe(750);

    // Matching the retried payment does not count it again.
    await client.remittance.create({
      data: {
        tag,
        merchantId,
        amount: 1_000,
        balance: 1_000,
        closedBy: createdAt,
        dueBy: createdAt,
        issuedAt: createdAt,
        status: 'ISSUED',
      },
    });
    expect(await closingAfter(4)).toBe(750);
    const remittance = await client.remittance.findUniqueOrThrow({ where: { tag } });
    expect(remittance.status).toBe('RECEIVED');

    // Giving up on the others after five tries leaves them counted too.
    expect(await closingAfter(5)).toBe(750);
    expect(await closingAfter(6)).toBe(750);
    expect(await client.debit.count({ where: { status: 'UNMATCHED' } })).toBe(1);
  });

  it('counts a waiting payment once on an account that is matched by hand', async () => {
    const { client } = fixture;
    const { id: bankAccountId, balance: opening } = await client.bankAccount.findFirstOrThrow();
    await client.bankAccount.update({
      where: { id: bankAccountId },
      data: { reconciliationType: 'MANUAL' },
    });
    const createdAt = new Date('2035-02-01T00:00:00.000Z');
    const credit = await client.credit.create({
      data: { bankAccountId, amount: 1_000, detailOne: 'NO REFERENCE', createdAt },
    });
    const debit = await client.debit.create({
      data: { bankAccountId, amount: 300, detailOne: 'NO REFERENCE', createdAt },
    });

    for (let day = 1; day <= 3; day += 1) {
      const now = new Date(Date.UTC(2035, 1, day, 5));
      await finishManualJob(
        client,
        await createManualJob(client, { type: 'reconcile-trustee', bankAccountId }, now),
      );
      const account = await client.bankAccount.findUniqueOrThrow({ where: { id: bankAccountId } });
      expect(account.balance - opening).toBe(700);
    }

    // Both still wait to be matched by hand.
    expect(await client.credit.findUniqueOrThrow({ where: { id: credit.id } })).toMatchObject({
      status: 'UNRECONCILED',
      matchAttemptCount: 0,
    });
    expect(await client.debit.findUniqueOrThrow({ where: { id: debit.id } })).toMatchObject({
      status: 'UNRECONCILED',
      matchAttemptCount: 0,
    });
  });
});
