import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readReconciliationReportWithClient } from '@/services/reporting/tracking';
import { prepareJob, runJobPhase } from '@/system/scheduling/phases';
import { addTrusteeAccount, loadTrusteeAccount } from '@/tests/integration/demos';
import { startDatabaseFixture } from '@/tests/integration/fixture';
import {
  dispatchableJobIds,
  prepareJobPlan,
  readJob,
  runJob,
  runPhases,
  scheduleJob,
} from '@/tests/integration/jobs';
import { createIssuedRemittance } from '@/tests/integration/remittances';
import { createScheduledSettlement } from '@/tests/integration/settlements';

const CREATED_AT = new Date('2032-01-01T03:00:00.000Z');
const A_MINUTE_LATER = new Date('2032-01-01T03:01:00.000Z');
const DUE_BY = new Date('2032-01-02T00:00:00.000Z');
const TIMES = { createdAt: CREATED_AT, dueBy: DUE_BY };

describe.sequential('reconciliation', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let bankAccountId: number;

  beforeEach(async () => {
    fixture = await startDatabaseFixture();
    ({ id: bankAccountId } = await loadTrusteeAccount(fixture.client));
  });

  afterEach(async () => {
    await fixture?.dispose();
  });

  const reconcile = (scheduledAt = CREATED_AT, accountId = bankAccountId) =>
    scheduleJob(
      fixture.client,
      { type: 'reconcile-trustee', bankAccountId: accountId },
      scheduledAt,
    );

  const payIn = (tag: string, amount: number, createdAt = CREATED_AT, accountId = bankAccountId) =>
    fixture.client.credit.create({
      data: { bankAccountId: accountId, amount, detailOne: tag, createdAt },
    });

  const payOut = (tag: string, amount: number, createdAt = CREATED_AT, accountId = bankAccountId) =>
    fixture.client.debit.create({
      data: { bankAccountId: accountId, amount, detailOne: tag, createdAt },
    });

  const readRemittance = (tag: string) =>
    fixture.client.remittance.findUniqueOrThrow({ where: { tag } });
  const readSettlement = (tag: string) =>
    fixture.client.settlement.findUniqueOrThrow({ where: { tag } });
  const readDonation = (tag: string) =>
    fixture.client.donation.findUniqueOrThrow({ where: { tag } });
  const readCredit = (id: number) => fixture.client.credit.findUniqueOrThrow({ where: { id } });
  const readDebit = (id: number) => fixture.client.debit.findUniqueOrThrow({ where: { id } });

  it('continues after an interruption in any step, and refuses to complete with a payment missing', async () => {
    const { client } = fixture;
    const { tag: remittanceTag } = await createIssuedRemittance(client, {
      ...TIMES,
      tag: 'REM-KUL-MCG-7200001-V0',
      amount: 20_000,
    });
    const { tag: settlementTag } = await createScheduledSettlement(client, {
      ...TIMES,
      tag: 'ADV-KUL-TLF-7200001-V0',
      amount: 7_000,
    });
    const { id: creditId } = await payIn(remittanceTag, 20_000);
    const { id: debitId } = await payOut(settlementTag, 7_000);
    const jobId = await reconcile();
    const { reconciliation: plan } = await prepareJobPlan(client, jobId, 'reconcile-trustee');
    expect(plan.credits.matched).toEqual([[creditId, remittanceTag]]);
    expect(plan.debits.matched).toEqual([[debitId, settlementTag]]);
    const reconciliationTag = plan.reconciliation.tag;

    // Before each step, store what an interrupted attempt could have written already.
    await runPhases(client, jobId, ['reconciliation-header', 'reconciliation-header']);

    await client.creditReconciliation.create({
      data: { creditId, reconciliationTag, remittanceTag },
    });
    await client.credit.update({ where: { id: creditId }, data: { status: 'RECONCILED' } });
    await runPhases(client, jobId, ['reconciliation-credits', 'reconciliation-credits']);

    await client.debitReconciliation.create({
      data: { debitId, reconciliationTag, settlementTag },
    });
    await client.debit.update({ where: { id: debitId }, data: { status: 'RECONCILED' } });
    await runPhases(client, jobId, ['reconciliation-debits', 'reconciliation-debits']);

    const advice = plan.credits.advices.find(({ tag }) => tag === remittanceTag)!;
    expect(advice.balance).toBe(0);
    await client.remittance.update({
      where: { tag: remittanceTag },
      data: {
        balance: 0,
        status: 'RECEIVED',
        receivedAt: advice.latestTransactionAt,
        lastReconciliationTag: reconciliationTag,
      },
    });
    await runPhases(client, jobId, ['reconciliation-advices', 'reconciliation-advices']);

    await client.creditReconciliation.deleteMany({ where: { creditId } });
    await client.credit.update({ where: { id: creditId }, data: { status: 'UNRECONCILED' } });
    await expect(runJobPhase(jobId, 'reconciliation-complete', client)).rejects.toThrow(
      'credit reconciliation links: expected 1, found 0',
    );
    expect(await readJob(client, jobId)).toMatchObject({ status: 'RUNNING', failureCount: 1 });

    await runPhases(client, jobId, [
      'reconciliation-credits',
      'reconciliation-complete',
      'reconciliation-complete',
    ]);
    expect((await readJob(client, jobId)).status).toBe('COMPLETED');
    expect(await client.reconciliationRun.findUniqueOrThrow({ where: { jobId } })).toMatchObject({
      status: 'COMPLETED',
    });
    expect({
      credits: await client.creditReconciliation.count({ where: { creditId } }),
      debits: await client.debitReconciliation.count({ where: { debitId } }),
    }).toEqual({ credits: 1, debits: 1 });
    const report = await readReconciliationReportWithClient(client, reconciliationTag);
    expect(report?.creditReconciliations).toHaveLength(1);
    expect(report?.debitReconciliations).toHaveLength(1);
  });

  it('leaves payments on another account alone', async () => {
    const { client } = fixture;
    const { id: otherId } = await addTrusteeAccount(client, {
      tag: 'ISOLATED',
      balance: 50_000,
      ownService: true,
    });
    const { tag: remittanceTag } = await createIssuedRemittance(client, {
      ...TIMES,
      tag: 'REM-KUL-MCG-7310001-V0',
      amount: 20_000,
    });
    const { tag: settlementTag } = await createScheduledSettlement(client, {
      ...TIMES,
      tag: 'ADV-KUL-TLF-7310001-V0',
      amount: 7_000,
    });
    const credit = await payIn(remittanceTag, 20_000);
    const debit = await payOut(settlementTag, 7_000);
    const otherCredit = await payIn(remittanceTag, 20_000, CREATED_AT, otherId);
    const otherDebit = await payOut(settlementTag, 7_000, CREATED_AT, otherId);
    const { balance: opening } = await loadTrusteeAccount(client);

    await runJob(client, await reconcile());

    expect((await readCredit(credit.id)).status).toBe('RECONCILED');
    expect((await readDebit(debit.id)).status).toBe('RECONCILED');
    expect((await readCredit(otherCredit.id)).status).toBe('UNRECONCILED');
    expect((await readDebit(otherDebit.id)).status).toBe('UNRECONCILED');
    expect((await loadTrusteeAccount(client)).balance).toBe(opening + 13_000);
    const other = await client.bankAccount.findUniqueOrThrow({ where: { id: otherId } });
    expect(other.balance).toBe(50_000);
    expect((await readRemittance(remittanceTag)).status).toBe('RECEIVED');

    const otherJobId = await reconcile(new Date('2032-01-01T04:00:00.000Z'), otherId);
    const { reconciliation } = await prepareJobPlan(client, otherJobId, 'reconcile-trustee');
    expect(reconciliation).toMatchObject({
      credits: { advices: [], matched: [], unmatched: [otherCredit.id] },
      debits: { advices: [], matched: [], unmatched: [otherDebit.id] },
    });
  });

  it('refuses a payment above what a shop owes, and accepts one in parts', async () => {
    const { client } = fixture;
    const overpaid = await createIssuedRemittance(client, {
      ...TIMES,
      tag: 'REM-KUL-MCG-7320001-V0',
      amount: 10_000,
    });
    const inParts = await createIssuedRemittance(client, {
      ...TIMES,
      tag: 'REM-KUL-MCG-7320002-V0',
      amount: 10_000,
    });
    const tooMuch = await payIn(overpaid.tag, 15_000);
    const parts = [
      await payIn(inParts.tag, 6_000),
      await payIn(inParts.tag, 4_000, A_MINUTE_LATER),
    ];
    await runJob(client, await reconcile());

    expect(await readCredit(tooMuch.id)).toMatchObject({
      status: 'UNRECONCILED',
      matchAttemptCount: 1,
    });
    expect(await readRemittance(overpaid.tag)).toMatchObject({ balance: 10_000, status: 'ISSUED' });
    expect((await readDonation(overpaid.donationTag)).status).toBe('ACKNOWLEDGED');
    for (const { id } of parts) expect((await readCredit(id)).status).toBe('RECONCILED');
    expect(await readRemittance(inParts.tag)).toMatchObject({ balance: 0, status: 'RECEIVED' });
    expect(await readDonation(inParts.donationTag)).toMatchObject({
      status: 'REMITTED',
      remittedAt: A_MINUTE_LATER,
    });
  });

  it('refuses a payment above what a charity is owed, and accepts one in parts', async () => {
    const { client } = fixture;
    const overpaid = await createScheduledSettlement(client, {
      ...TIMES,
      tag: 'ADV-KUL-TLF-7321001-V0',
      amount: 7_000,
    });
    const inParts = await createScheduledSettlement(client, {
      ...TIMES,
      tag: 'ADV-KUL-TLF-7321002-V0',
      amount: 7_000,
    });
    const tooMuch = await payOut(overpaid.tag, 10_000);
    const parts = [
      await payOut(inParts.tag, 4_000),
      await payOut(inParts.tag, 3_000, A_MINUTE_LATER),
    ];
    await runJob(client, await reconcile());

    expect(await readDebit(tooMuch.id)).toMatchObject({
      status: 'UNRECONCILED',
      matchAttemptCount: 1,
    });
    expect(await readSettlement(overpaid.tag)).toMatchObject({
      balance: 7_000,
      status: 'SCHEDULED',
    });
    expect((await readDonation(overpaid.donationTag)).status).toBe('SCHEDULED');
    for (const { id } of parts) expect((await readDebit(id)).status).toBe('RECONCILED');
    expect(await readSettlement(inParts.tag)).toMatchObject({ balance: 0, status: 'RELEASED' });
    expect(await readDonation(inParts.donationTag)).toMatchObject({
      status: 'RELEASED',
      releasedAt: A_MINUTE_LATER,
    });
  });

  it('changes only the remittances and settlements that were paid', async () => {
    const { client } = fixture;
    // Already late, so a job that looked at the unpaid ones would mark them.
    const late = { ...TIMES, dueBy: new Date('2031-12-15T00:00:00.000Z'), amount: 5_000 };
    const unpaidIn = await createIssuedRemittance(client, {
      ...late,
      tag: 'REM-KUL-MCG-7330001-V0',
    });
    const paidIn = await createIssuedRemittance(client, { ...late, tag: 'REM-KUL-MCG-7330002-V0' });
    const unpaidOut = await createScheduledSettlement(client, {
      ...late,
      tag: 'ADV-KUL-TLF-7330001-V0',
    });
    const paidOut = await createScheduledSettlement(client, {
      ...late,
      tag: 'ADV-KUL-TLF-7330002-V0',
    });
    await payIn(paidIn.tag, 5_000);
    await payOut(paidOut.tag, 5_000);

    const jobId = await reconcile();
    const { reconciliation } = await prepareJobPlan(client, jobId, 'reconcile-trustee');
    const { credits, debits } = reconciliation;
    expect(credits.touchedAdviceTags).toEqual([paidIn.tag]);
    expect(debits.touchedAdviceTags).toEqual([paidOut.tag]);
    expect(credits.advices.map(({ tag }) => tag).sort()).toEqual([unpaidIn.tag, paidIn.tag]);
    expect(debits.advices.map(({ tag }) => tag).sort()).toEqual([unpaidOut.tag, paidOut.tag]);
    await runJob(client, jobId);

    expect(await readRemittance(unpaidIn.tag)).toMatchObject({
      status: 'ISSUED',
      lastReconciliationTag: null,
    });
    expect((await readDonation(unpaidIn.donationTag)).status).toBe('ACKNOWLEDGED');
    expect(await readSettlement(unpaidOut.tag)).toMatchObject({
      status: 'SCHEDULED',
      lastReconciliationTag: null,
    });
    expect((await readDonation(unpaidOut.donationTag)).status).toBe('SCHEDULED');
    expect(await readRemittance(paidIn.tag)).toMatchObject({
      status: 'RECEIVED',
      lastReconciliationTag: expect.stringMatching(/^REC-/),
    });
    expect((await readDonation(paidIn.donationTag)).status).toBe('REMITTED');
    expect(await readSettlement(paidOut.tag)).toMatchObject({
      status: 'RELEASED',
      lastReconciliationTag: expect.stringMatching(/^REC-/),
    });
    expect((await readDonation(paidOut.donationTag)).status).toBe('RELEASED');
  });

  it('gives up on matching a payment after five tries', async () => {
    const { client } = fixture;
    const { tag } = await createIssuedRemittance(client, {
      ...TIMES,
      tag: 'REM-KUL-MCG-7322001-V0',
      amount: 10_000,
    });
    const { id } = await payIn(tag, 15_000);
    await client.credit.update({ where: { id }, data: { matchAttemptCount: 4 } });
    await runJob(client, await reconcile());
    expect(await readCredit(id)).toMatchObject({ status: 'UNMATCHED', matchAttemptCount: 5 });
  });

  it('matches nothing on an account that is matched by hand', async () => {
    const { client } = fixture;
    await client.bankAccount.update({
      where: { id: bankAccountId },
      data: { reconciliationType: 'MANUAL' },
    });
    const { tag } = await createIssuedRemittance(client, {
      ...TIMES,
      tag: 'REM-KUL-MCG-7323001-V0',
      amount: 10_000,
    });
    const { id } = await payIn(tag, 10_000);
    const jobId = await reconcile();
    const { reconciliation } = await prepareJobPlan(client, jobId, 'reconcile-trustee');
    expect(reconciliation.credits).toMatchObject({
      matched: [],
      unmatched: [],
      terminalUnmatched: [],
    });
    await runJob(client, jobId);
    expect(await readCredit(id)).toMatchObject({ status: 'UNRECONCILED', matchAttemptCount: 0 });
  });

  it('does not overwrite a newer account balance', async () => {
    const { client } = fixture;
    const newer = {
      balance: 999_999,
      lastReconciliationTag: 'REC-NEWER',
      lastReconciliationAt: new Date('2033-01-01T00:00:00.000Z'),
    };
    await client.bankAccount.update({ where: { id: bankAccountId }, data: newer });
    const jobId = await reconcile();
    await prepareJob(jobId, client);
    await runPhases(client, jobId, [
      'reconciliation-header',
      'reconciliation-credits',
      'reconciliation-debits',
    ]);
    await expect(runJobPhase(jobId, 'reconciliation-advices', client)).rejects.toThrow(
      `Bank account ${bankAccountId} does not match reconciliation`,
    );
    expect(await loadTrusteeAccount(client)).toMatchObject(newer);
  });

  it('runs one job at a time for an account, and other accounts beside it', async () => {
    const { client } = fixture;
    const { id: secondId } = await addTrusteeAccount(client, { tag: 'SECOND' });
    const newerAt = new Date('2032-01-01T05:00:00.000Z');
    const newer = await reconcile(newerAt);
    await prepareJob(newer, client);
    await runPhases(client, newer, ['reconciliation-header']);
    expect((await readJob(client, newer)).status).toBe('RUNNING');

    const older = await reconcile(new Date('2032-01-01T04:00:00.000Z'));
    await expect(prepareJob(older, client)).rejects.toThrow(
      `Active reconciliation job ${newer} must complete first`,
    );
    expect(await dispatchableJobIds(client)).toEqual([newer]);

    const second = await reconcile(newerAt, secondId);
    await prepareJob(second, client);
    expect((await readJob(client, second)).status).toBe('PREPARED');
  });
});
