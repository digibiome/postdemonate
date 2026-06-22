import { readFile, readdir } from 'node:fs/promises';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { unstable_splitSqlQuery, unstable_startWorker } from 'wrangler';

type WorkerHandle = Awaited<ReturnType<typeof unstable_startWorker>>;
type RpcResponse<T> = { ok: true; result: T } | { ok: false; error: string };

describe.sequential('D1-safe scheduled job state machines in workerd', () => {
  let worker: WorkerHandle;

  async function rpc<T>(input: object, allowFailure = false) {
    const response = await worker.fetch('http://scheduled-jobs.test/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
    const body = (await response.json()) as RpcResponse<T>;
    if (!body.ok && !allowFailure) throw new Error(body.error);
    return { response, body };
  }

  async function sql<T extends Record<string, unknown>>(query: string, params: unknown[] = []) {
    const { body } = await rpc<{ results: T[] }>({ action: 'sql', query, params });
    if (!body.ok) throw new Error(body.error);
    return body.result.results;
  }

  async function run(query: string, params: unknown[] = []) {
    await rpc({ action: 'sql', mode: 'run', query, params });
  }

  beforeAll(async () => {
    worker = await unstable_startWorker({
      config: 'wrangler.test.jsonc',
      dev: { persist: false, logLevel: 'error', inspector: false },
    });
    await worker.ready;
    const migrationNames = (await readdir('database/migrations'))
      .filter((name) => name.endsWith('.sql'))
      .sort();
    const migrations = await Promise.all(
      migrationNames.map(async (name) => ({
        name,
        queries: unstable_splitSqlQuery(await readFile(`database/migrations/${name}`, 'utf8')),
      })),
    );
    await rpc({ action: 'migrate', migrations });
  });

  afterAll(async () => {
    await worker?.dispose();
  });

  it('keeps one named scheduler alarm aligned with database cron changes', async () => {
    const referenceTime = Date.parse('2040-01-01T00:01:00.000Z');
    const first = await rpc<{
      logicalScheduledAt: string;
      alarmAt: string;
      reason: string;
    }>({ action: 'schedulerEnsure', referenceTime });
    if (!first.body.ok) throw new Error(first.body.error);
    expect(first.body.result).toMatchObject({
      logicalScheduledAt: '2040-01-01T00:12:00.000Z',
      alarmAt: '2040-01-01T00:12:00.000Z',
      reason: 'domain',
    });

    const repaired = await rpc<{
      logicalScheduledAt: string;
      alarmAt: string;
      reason: string;
    }>({ action: 'schedulerEnsure', referenceTime: Date.parse('2040-01-01T01:01:00.000Z') });
    if (!repaired.body.ok) throw new Error(repaired.body.error);
    expect(repaired.body.result).toMatchObject({
      logicalScheduledAt: '2040-01-01T00:12:00.000Z',
      alarmAt: '2040-01-01T00:12:00.000Z',
      reason: 'domain',
    });

    await run("UPDATE Merchant SET acknowledgementFrequency = '5 * * * *' WHERE tag = 'CHRIS'");
    const changed = await rpc<{
      logicalScheduledAt: string;
      alarmAt: string;
      reason: string;
    }>({ action: 'schedulerReschedule', referenceTime });
    if (!changed.body.ok) throw new Error(changed.body.error);
    expect(changed.body.result).toMatchObject({
      logicalScheduledAt: '2040-01-01T00:05:00.000Z',
      alarmAt: '2040-01-01T00:05:00.000Z',
      reason: 'domain',
    });

    const inspected = await rpc<{
      state: { logicalScheduledAt: string; reason: string };
      alarmAt: string;
    }>({ action: 'schedulerInspect' });
    if (!inspected.body.ok) throw new Error(inspected.body.error);
    expect(inspected.body.result).toMatchObject({
      state: { logicalScheduledAt: '2040-01-01T00:05:00.000Z', reason: 'domain' },
      alarmAt: '2040-01-01T00:05:00.000Z',
    });
    await run("UPDATE Merchant SET acknowledgementFrequency = '12 * * * *' WHERE tag = 'CHRIS'");
  });

  it('deduplicates duplicate dispatcher invocations by database job and child ID', async () => {
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'simulate-merchant-remittance', merchantId: 6 },
      scheduledAt: '2027-01-01T00:00:42.000Z',
      key: 'inbound-MCG',
      repeat: 2,
      concurrent: true,
    });
    if (!body.ok) throw new Error(body.error);
    expect(body.result.jobId).toBe('sj-v1-inbound-6-202701010000');
    const [count] = await sql<{ count: number }>(
      'SELECT COUNT(*) AS count FROM ScheduledJobRun WHERE id = ?',
      [body.result.jobId],
    );
    expect(count.count).toBe(1);
  });

  it('rejects invalid persisted plans without overwriting them', async () => {
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'simulate-trustee-settlement', bankAccountId: 1 },
      scheduledAt: '2027-01-01T00:01:00.000Z',
      key: 'outbound-KULMBB',
    });
    if (!body.ok) throw new Error(body.error);
    const invalidPlan = '{"version":1,"type":"simulate-trustee-settlement"}';
    await run('UPDATE ScheduledJobRun SET planJson = ? WHERE id = ?', [
      invalidPlan,
      body.result.jobId,
    ]);
    const failed = await rpc({ action: 'prepare', jobId: body.result.jobId }, true);
    expect(failed.response.status).toBe(500);
    if (failed.body.ok) throw new Error('Invalid plan unexpectedly passed');
    expect(failed.body.error).toContain('Invalid simulation plan');
    const [job] = await sql<{ planJson: string }>(
      'SELECT planJson FROM ScheduledJobRun WHERE id = ?',
      [body.result.jobId],
    );
    expect(job.planJson).toBe(invalidPlan);
  });

  it('completes a zero-work job only after verifying the empty persisted plan', async () => {
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'simulate-merchant-remittance', merchantId: 14 },
      scheduledAt: '2027-01-01T00:02:00.000Z',
      key: 'inbound-CHRIS',
    });
    if (!body.ok) throw new Error(body.error);
    const prepared = await rpc<{ items: unknown[] }>({
      action: 'prepare',
      jobId: body.result.jobId,
    });
    if (!prepared.body.ok) throw new Error(prepared.body.error);
    expect(prepared.body.result.items).toEqual([]);
    await rpc({ action: 'execute', jobId: body.result.jobId });
    await rpc({ action: 'complete', jobId: body.result.jobId });
    const [job] = await sql<{ status: string; resultKey: string }>(
      'SELECT status, resultKey FROM ScheduledJobRun WHERE id = ?',
      [body.result.jobId],
    );
    expect(job).toMatchObject({ status: 'COMPLETED', resultKey: 'credits:0' });
  });

  it('completes empty settlement issuance without creating an empty PAY', async () => {
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'issue-trustee-settlements', bankAccountId: 1 },
      scheduledAt: '2027-01-01T01:00:00.000Z',
      key: 'settlement-KULMBB-empty',
    });
    if (!body.ok) throw new Error(body.error);
    const prepared = await rpc<{ paymentSchedule: null; advices: unknown[] }>({
      action: 'prepare',
      jobId: body.result.jobId,
    });
    if (!prepared.body.ok) throw new Error(prepared.body.error);
    expect(prepared.body.result).toMatchObject({ paymentSchedule: null, advices: [] });
    await rpc({ action: 'execute', jobId: body.result.jobId });
    await rpc({ action: 'complete', jobId: body.result.jobId });
    const [job] = await sql<{ status: string; resultKey: string }>(
      'SELECT status, resultKey FROM ScheduledJobRun WHERE id = ?',
      [body.result.jobId],
    );
    const [schedules] = await sql<{ count: number }>(
      'SELECT COUNT(*) AS count FROM PaymentSchedule WHERE scheduledJobId = ?',
      [body.result.jobId],
    );
    expect(job).toEqual({ status: 'COMPLETED', resultKey: 'zero-work' });
    expect(schedules.count).toBe(0);
  });

  it('makes concurrent simulation retries harmless', async () => {
    await run(
      `INSERT INTO Remittance
       (tag, merchantId, amount, balance, count, closedBy, dueBy, createdAt, updatedAt, issuedAt, status, openReason)
       VALUES (?, 6, 12345, 12345, 1, ?, ?, ?, ?, ?, 'ISSUED', 'SCHEDULED_ROTATION')`,
      [
        'REM-KUL-MCG-7000001-V0',
        '2027-01-01T00:00:00.000Z',
        '2027-01-02T00:00:00.000Z',
        '2027-01-01T00:00:00.000Z',
        '2027-01-01T00:00:00.000Z',
        '2027-01-01T00:00:00.000Z',
      ],
    );
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'simulate-merchant-remittance', merchantId: 6 },
      scheduledAt: '2027-01-01T00:03:00.000Z',
      key: 'inbound-MCG',
    });
    if (!body.ok) throw new Error(body.error);
    await rpc({ action: 'prepare', jobId: body.result.jobId });
    await rpc({ action: 'execute', jobId: body.result.jobId, repeat: 2, concurrent: true });
    await rpc({ action: 'execute', jobId: body.result.jobId });
    await rpc({ action: 'complete', jobId: body.result.jobId });
    const [credit] = await sql<{ count: number }>(
      'SELECT COUNT(*) AS count FROM Credit WHERE simulationKey = ?',
      ['REM-KUL-MCG-7000001-V0'],
    );
    expect(credit.count).toBe(1);
  });

  it('deduplicates acknowledgement rows and scheduled markers', async () => {
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'rotate-acknowledgement', partnershipId: 1 },
      scheduledAt: '2027-01-01T01:00:00.000Z',
      key: 'ack-MCG-BOOKS',
    });
    if (!body.ok) throw new Error(body.error);
    await rpc({ action: 'prepare', jobId: body.result.jobId });
    await rpc({ action: 'execute', jobId: body.result.jobId, repeat: 2, concurrent: true });
    await rpc({ action: 'execute', jobId: body.result.jobId });
    await rpc({ action: 'complete', jobId: body.result.jobId, repeat: 2 });
    const [acknowledgements] = await sql<{ count: number }>(
      'SELECT COUNT(*) AS count FROM Acknowledgement WHERE scheduledJobId = ?',
      [body.result.jobId],
    );
    const [remittances] = await sql<{ count: number }>(
      'SELECT COUNT(*) AS count FROM Remittance WHERE scheduledJobId = ?',
      [body.result.jobId],
    );
    const [open] = await sql<{ count: number }>(
      "SELECT COUNT(*) AS count FROM Acknowledgement WHERE partnershipId = 1 AND status = 'OPEN'",
    );
    expect({
      acknowledgements: acknowledgements.count,
      remittances: remittances.count,
      open: open.count,
    }).toEqual({ acknowledgements: 1, remittances: 1, open: 1 });
  });

  it('deduplicates remittance issuance and supersession retries', async () => {
    for (const [index, tag] of [
      'REM-KUL-VERDANT-7100001-V0',
      'REM-KUL-VERDANT-7100002-V0',
    ].entries()) {
      await run(
        `INSERT INTO Remittance
         (tag, merchantId, amount, balance, count, closedBy, dueBy, createdAt, updatedAt, closedAt, status, openReason)
         VALUES (?, 8, ?, ?, 1, ?, ?, ?, ?, ?, 'CLOSED', 'SCHEDULED_ROTATION')`,
        [
          tag,
          5_000 + index,
          5_000 + index,
          '2027-01-01T00:00:00.000Z',
          '2027-01-02T00:00:00.000Z',
          `2027-01-01T00:0${index}:00.000Z`,
          `2027-01-01T00:0${index}:00.000Z`,
          '2027-01-01T00:00:00.000Z',
        ],
      );
    }
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'issue-merchant-remittance', merchantId: 8 },
      scheduledAt: '2027-01-01T11:00:00.000Z',
      key: 'remittance-VERDANT',
    });
    if (!body.ok) throw new Error(body.error);
    await rpc({ action: 'prepare', jobId: body.result.jobId });
    await rpc({ action: 'execute', jobId: body.result.jobId, repeat: 2, concurrent: true });
    await rpc({ action: 'execute', jobId: body.result.jobId });
    await rpc({ action: 'complete', jobId: body.result.jobId });
    const [supersessions] = await sql<{ count: number }>(
      `SELECT COUNT(*) AS count FROM RemittanceSupersession
       WHERE fromRemittanceTag IN ('REM-KUL-VERDANT-7100001-V0', 'REM-KUL-VERDANT-7100002-V0')`,
    );
    const [markers] = await sql<{ count: number }>(
      'SELECT COUNT(*) AS count FROM Remittance WHERE scheduledJobId = ?',
      [body.result.jobId],
    );
    const [pending] = await sql<{ count: number }>(
      `SELECT COUNT(*) AS count FROM Remittance
       WHERE tag IN ('REM-KUL-VERDANT-7100001-V0', 'REM-KUL-VERDANT-7100002-V0')
       AND status IN ('OPEN', 'CLOSED')`,
    );
    expect({
      supersessions: supersessions.count,
      markers: markers.count,
      pending: pending.count,
    }).toEqual({ supersessions: 2, markers: 1, pending: 0 });
  });

  it('issues one PAY with charity ADVs and releases their donations end to end', async () => {
    const issuedAt = '2027-02-01T00:00:00.000Z';
    for (const source of [
      {
        remittance: 'REM-KUL-MCG-7300001-V0',
        acknowledgement: 'ACK-KUL-MCG-BOOKS-TLF-730000000001-V0',
        donation: 'DON-SETTLEMENT-TLF',
        merchantId: 6,
        partnershipId: 1,
        pointId: 1,
        amount: 100,
      },
      {
        remittance: 'REM-KUL-VERDANT-7300002-V0',
        acknowledgement: 'ACK-KUL-VERDANT-HOPE-WGATE-730000000002-V0',
        donation: 'DON-SETTLEMENT-WGATE',
        merchantId: 8,
        partnershipId: 2,
        pointId: 2,
        amount: 200,
      },
    ]) {
      await run(
        `INSERT INTO Remittance
         (tag, merchantId, amount, balance, count, closedBy, dueBy, createdAt, updatedAt, closedAt, issuedAt, receivedAt, status, openReason, closeReason)
         VALUES (?, ?, ?, 0, 1, ?, ?, ?, ?, ?, ?, ?, 'RECEIVED', 'SCHEDULED_ROTATION', 'SCHEDULED_ROTATION')`,
        [
          source.remittance,
          source.merchantId,
          source.amount,
          issuedAt,
          issuedAt,
          issuedAt,
          issuedAt,
          issuedAt,
          issuedAt,
          issuedAt,
        ],
      );
      await run(
        `INSERT INTO Acknowledgement
         (tag, partnershipId, remittanceTag, amount, count, closedBy, createdAt, updatedAt, closedAt, status, openReason, closeReason)
         VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, 'CLOSED', 'SCHEDULED_ROTATION', 'SCHEDULED_ROTATION')`,
        [
          source.acknowledgement,
          source.partnershipId,
          source.remittance,
          source.amount,
          issuedAt,
          issuedAt,
          issuedAt,
          issuedAt,
        ],
      );
      await run(
        `INSERT INTO Donation
         (tag, partnershipId, pointId, acknowledgementTag, currency, amount, createdAt, issuedAt, dueRemit, remittedAt, dueRelease, status)
         VALUES (?, ?, ?, ?, 'MYR', ?, ?, ?, ?, ?, ?, 'REMITTED')`,
        [
          source.donation,
          source.partnershipId,
          source.pointId,
          source.acknowledgement,
          source.amount,
          issuedAt,
          issuedAt,
          issuedAt,
          issuedAt,
          '2027-02-02T02:00:00.000Z',
        ],
      );
    }

    const issuance = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'issue-trustee-settlements', bankAccountId: 1 },
      scheduledAt: '2027-02-01T01:00:00.000Z',
      key: 'settlement-KULMBB',
    });
    if (!issuance.body.ok) throw new Error(issuance.body.error);
    const prepared = await rpc<{
      paymentSchedule: { tag: string; amount: number; count: number };
      advices: Array<{ tag: string; amount: number; count: number }>;
    }>({ action: 'prepare', jobId: issuance.body.result.jobId });
    if (!prepared.body.ok) throw new Error(prepared.body.error);
    expect(prepared.body.result.paymentSchedule).toMatchObject({ amount: 300, count: 2 });
    expect(prepared.body.result.advices).toHaveLength(2);
    expect(prepared.body.result.advices.every(({ tag }) => tag.startsWith('ADV-KUL-'))).toBe(true);
    await rpc({
      action: 'execute',
      jobId: issuance.body.result.jobId,
      repeat: 2,
      concurrent: true,
    });
    await rpc({ action: 'execute', jobId: issuance.body.result.jobId });
    await rpc({ action: 'complete', jobId: issuance.body.result.jobId, repeat: 2 });

    const [payment] = await sql<{ amount: number; count: number; advices: number }>(
      `SELECT p.amount, p.count, COUNT(s.id) AS advices
       FROM PaymentSchedule p LEFT JOIN Settlement s ON s.paymentScheduleTag = p.tag
       WHERE p.scheduledJobId = ? GROUP BY p.id`,
      [issuance.body.result.jobId],
    );
    const [assigned] = await sql<{ count: number }>(
      `SELECT COUNT(*) AS count FROM Donation
       WHERE tag IN ('DON-SETTLEMENT-TLF', 'DON-SETTLEMENT-WGATE')
       AND status = 'SCHEDULED' AND settlementTag LIKE 'ADV-%'`,
    );
    const [sources] = await sql<{ count: number }>(
      'SELECT COUNT(*) AS count FROM RemittanceSettlement WHERE settlementTag LIKE ?',
      ['ADV-KUL-%'],
    );
    expect(payment).toEqual({ amount: 300, count: 2, advices: 2 });
    expect({ assigned: assigned.count, sources: sources.count }).toEqual({
      assigned: 2,
      sources: 2,
    });

    const simulation = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'simulate-trustee-settlement', bankAccountId: 1 },
      scheduledAt: '2027-02-01T02:00:00.000Z',
      key: 'outbound-KULMBB',
    });
    if (!simulation.body.ok) throw new Error(simulation.body.error);
    await rpc({ action: 'prepare', jobId: simulation.body.result.jobId });
    await rpc({ action: 'execute', jobId: simulation.body.result.jobId, repeat: 2 });
    await rpc({ action: 'complete', jobId: simulation.body.result.jobId });

    const reconciliation = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: 1 },
      scheduledAt: '2027-02-01T03:00:00.000Z',
      key: 'reconciliation-KULMBB-settlement',
    });
    if (!reconciliation.body.ok) throw new Error(reconciliation.body.error);
    await rpc({ action: 'prepare', jobId: reconciliation.body.result.jobId });
    await rpc({
      action: 'reconciliation',
      jobId: reconciliation.body.result.jobId,
      phase: 'header',
    });
    await rpc({
      action: 'reconciliation',
      jobId: reconciliation.body.result.jobId,
      phase: 'credits',
    });
    await rpc({
      action: 'reconciliation',
      jobId: reconciliation.body.result.jobId,
      phase: 'debits',
    });
    await rpc({
      action: 'reconciliation',
      jobId: reconciliation.body.result.jobId,
      phase: 'advices',
    });
    await rpc({
      action: 'reconciliation',
      jobId: reconciliation.body.result.jobId,
      phase: 'complete',
    });

    const [released] = await sql<{ count: number }>(
      `SELECT COUNT(*) AS count FROM Donation
       WHERE tag IN ('DON-SETTLEMENT-TLF', 'DON-SETTLEMENT-WGATE')
       AND status = 'RELEASED' AND releasedAt IS NOT NULL`,
    );
    expect(released.count).toBe(2);
  });

  it('resumes partial writes in every reconciliation phase and refuses false completion', async () => {
    const timestamp = '2028-01-01T03:00:00.000Z';
    const remittanceTag = 'REM-KUL-MCG-7200001-V0';
    const settlementTag = 'ADV-KUL-TLF-7200001-V0';
    await run(
      `INSERT INTO Remittance
       (tag, merchantId, amount, balance, count, closedBy, dueBy, createdAt, updatedAt, issuedAt, status, openReason)
       VALUES (?, 6, 20000, 20000, 1, ?, ?, ?, ?, ?, 'ISSUED', 'SCHEDULED_ROTATION')`,
      [remittanceTag, timestamp, '2028-01-02T00:00:00.000Z', timestamp, timestamp, timestamp],
    );
    await run(
      `INSERT INTO Settlement
       (tag, trusteeAccountId, charityId, amount, balance, count, createdAt, dueBy, updatedAt, status)
       VALUES (?, 1, 5, 7000, 7000, 1, ?, ?, ?, 'SCHEDULED')`,
      [settlementTag, timestamp, '2028-01-02T00:00:00.000Z', timestamp],
    );
    await run(
      `INSERT INTO Credit (bankAccountId, amount, detailOne, createdAt, updatedAt)
       VALUES (1, 20000, ?, ?, ?)`,
      [remittanceTag, timestamp, timestamp],
    );
    await run(
      `INSERT INTO Debit (bankAccountId, amount, detailOne, createdAt, updatedAt)
       VALUES (1, 7000, ?, ?, ?)`,
      [settlementTag, timestamp, timestamp],
    );
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: 1 },
      scheduledAt: timestamp,
      key: 'reconciliation-KULMBB',
    });
    if (!body.ok) throw new Error(body.error);
    const prepared = await rpc<{
      reconciliation: {
        reconciliation: { tag: string };
        credits: {
          matched: Array<[number, string]>;
          advices: Array<{
            tag: string;
            balance: number;
            dueBy: string;
            latestTransactionAt?: string;
          }>;
        };
        debits: { matched: Array<[number, string]> };
      };
    }>({ action: 'prepare', jobId: body.result.jobId });
    if (!prepared.body.ok) throw new Error(prepared.body.error);
    const plan = prepared.body.result.reconciliation;
    const plannedCredit = plan.credits.matched.find(([, tag]) => tag === remittanceTag);
    const plannedDebit = plan.debits.matched.find(([, tag]) => tag === settlementTag);
    expect(plannedCredit).toBeDefined();
    expect(plannedDebit).toBeDefined();

    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'header', repeat: 2 });
    await run(
      `INSERT INTO CreditReconciliation (creditId, reconciliationTag, remittanceTag)
       VALUES (?, ?, ?)`,
      [plannedCredit![0], plan.reconciliation.tag, remittanceTag],
    );
    await run("UPDATE Credit SET status = 'RECONCILED' WHERE id = ?", [plannedCredit![0]]);
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'credits', repeat: 2 });
    await run(
      `INSERT INTO DebitReconciliation (debitId, reconciliationTag, settlementTag)
       VALUES (?, ?, ?)`,
      [plannedDebit![0], plan.reconciliation.tag, settlementTag],
    );
    await run("UPDATE Debit SET status = 'RECONCILED' WHERE id = ?", [plannedDebit![0]]);
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'debits', repeat: 2 });
    const partialAdvice = plan.credits.advices.find(({ tag }) => tag === remittanceTag);
    expect(partialAdvice).toBeDefined();
    const partialStatus =
      partialAdvice!.balance === 0
        ? 'RECEIVED'
        : new Date(timestamp) >= new Date(partialAdvice!.dueBy)
          ? 'DELAYED'
          : 'INCOMPLETE';
    await run(
      `UPDATE Remittance SET balance = ?, status = ?, receivedAt = ?, lastReconciliationTag = ?
       WHERE tag = ?`,
      [
        partialAdvice!.balance,
        partialStatus,
        partialStatus === 'RECEIVED' ? (partialAdvice!.latestTransactionAt ?? null) : null,
        plan.reconciliation.tag,
        remittanceTag,
      ],
    );
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'advices', repeat: 2 });

    await run('DELETE FROM CreditReconciliation WHERE creditId = ?', [plannedCredit![0]]);
    await run("UPDATE Credit SET status = 'UNRECONCILED' WHERE id = ?", [plannedCredit![0]]);
    const failed = await rpc(
      { action: 'reconciliation', jobId: body.result.jobId, phase: 'complete' },
      true,
    );
    expect(failed.response.status).toBe(500);
    const [incomplete] = await sql<{ status: string }>(
      'SELECT status FROM ScheduledJobRun WHERE id = ?',
      [body.result.jobId],
    );
    expect(incomplete.status).toBe('RUNNING');

    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'credits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'complete', repeat: 2 });
    const [completed] = await sql<{ jobStatus: string; runStatus: string }>(
      `SELECT j.status AS jobStatus, r.status AS runStatus
       FROM ScheduledJobRun j JOIN ReconciliationRun r ON r.jobId = j.id WHERE j.id = ?`,
      [body.result.jobId],
    );
    const [creditLinks] = await sql<{ count: number }>(
      'SELECT COUNT(*) AS count FROM CreditReconciliation WHERE creditId = ?',
      [plannedCredit![0]],
    );
    const [debitLinks] = await sql<{ count: number }>(
      'SELECT COUNT(*) AS count FROM DebitReconciliation WHERE debitId = ?',
      [plannedDebit![0]],
    );
    expect(completed).toEqual({ jobStatus: 'COMPLETED', runStatus: 'COMPLETED' });
    expect({ credits: creditLinks.count, debits: debitLinks.count }).toEqual({
      credits: 1,
      debits: 1,
    });
  });

  it('prevents a stale reconciliation from overwriting a newer bank balance', async () => {
    await run(
      `UPDATE BankAccount SET balance = 999999, lastReconciliationTag = 'REC-NEWER',
       lastReconciliationAt = '2030-01-01T00:00:00.000Z' WHERE id = 1`,
    );
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: 1 },
      scheduledAt: '2029-01-01T00:00:00.000Z',
      key: 'reconciliation-KULMBB-stale',
    });
    if (!body.ok) throw new Error(body.error);
    await rpc({ action: 'prepare', jobId: body.result.jobId });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'header' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'credits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'debits' });
    const failed = await rpc(
      { action: 'reconciliation', jobId: body.result.jobId, phase: 'advices' },
      true,
    );
    expect(failed.response.status).toBe(500);
    const [account] = await sql<{
      balance: number;
      lastReconciliationTag: string;
      lastReconciliationAt: string;
    }>('SELECT balance, lastReconciliationTag, lastReconciliationAt FROM BankAccount WHERE id = 1');
    expect(account.balance).toBe(999_999);
    expect(account.lastReconciliationTag).toBe('REC-NEWER');
    expect(account.lastReconciliationAt).toBe('2030-01-01T00:00:00.000Z');
  });
});
