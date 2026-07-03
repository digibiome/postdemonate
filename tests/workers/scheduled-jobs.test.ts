import { readFile, readdir } from 'node:fs/promises';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { unstable_splitSqlQuery, unstable_startWorker } from 'wrangler';

type WorkerHandle = Awaited<ReturnType<typeof unstable_startWorker>>;
type RpcResponse<T> = { ok: true; result: T } | { ok: false; error: string };

describe.sequential('D1-safe scheduled job state machines in workerd', () => {
  let worker: WorkerHandle;
  type DemoFixture = {
    key: string;
    partnershipId: number;
    pointId: number;
    merchantId: number;
    charityId: number;
  };
  let demos: Record<'mcgyver' | 'besco' | 'melodies' | 'airmalaysia' | 'chris', DemoFixture>;
  let trusteeAccountId: number;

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

  async function waitForWorkflow(jobId: string) {
    const deadline = Date.now() + 10_000;
    while (Date.now() < deadline) {
      const result = await rpc<{
        status: 'queued' | 'running' | 'complete' | 'errored' | 'terminated' | 'unknown';
        error?: { message: string };
        output?: unknown;
      }>({ action: 'workflowStatus', jobId });
      if (!result.body.ok) throw new Error(result.body.error);
      if (result.body.result.status === 'complete') return result.body.result;
      if (['errored', 'terminated', 'unknown'].includes(result.body.result.status)) {
        throw new Error(
          `Workflow ${jobId} entered ${result.body.result.status}: ${result.body.result.error?.message ?? 'no error detail'}`,
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error(`Workflow ${jobId} did not complete within 10 seconds`);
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
    const journeyRows = await sql<DemoFixture>(
      `SELECT d.key, d.partnershipId, d.pointId, p.merchantId, c.charityId
       FROM DemoJourney d
       JOIN Partnership p ON p.id = d.partnershipId
       JOIN Campaign c ON c.id = p.campaignId
       ORDER BY d.position`,
    );
    expect(journeyRows).toHaveLength(5);
    demos = Object.fromEntries(
      journeyRows.map((journey) => [journey.key, journey]),
    ) as typeof demos;
    const accounts = await sql<{ id: number }>(
      `SELECT b.id FROM BankAccount b
       JOIN Trusteeship t ON t.bankAccountId = b.id
       WHERE b.tag = ?`,
      ['KULMBB'],
    );
    expect(accounts).toHaveLength(1);
    trusteeAccountId = accounts[0].id;
  });

  afterAll(async () => {
    await worker?.dispose();
  });

  it('resolves every demo key without exposing seed-order IDs', async () => {
    for (const journey of Object.values(demos)) {
      const resolved = await rpc<{
        partnershipId: number;
        pointId: number;
        currency: string;
      }>({ action: 'resolveDemo', key: journey.key });
      if (!resolved.body.ok) throw new Error(resolved.body.error);
      expect(resolved.body.result).toEqual({
        partnershipId: journey.partnershipId,
        pointId: journey.pointId,
        currency: 'MYR',
      });
    }
    const missing = await rpc({ action: 'resolveDemo', key: 'missing-demo' }, true);
    expect(missing.response.status).toBe(500);
    if (missing.body.ok) throw new Error('Missing demo unexpectedly resolved');
    expect(missing.body.error).toContain('does not exist');

    await run('UPDATE DemoJourney SET pointId = ? WHERE key = ?', [
      demos.besco.pointId,
      demos.mcgyver.key,
    ]);
    try {
      const mismatched = await rpc({ action: 'resolveDemo', key: demos.mcgyver.key }, true);
      expect(mismatched.response.status).toBe(500);
      if (mismatched.body.ok) throw new Error('Mismatched demo unexpectedly resolved');
      expect(mismatched.body.error).toContain('different merchants');
    } finally {
      await run('UPDATE DemoJourney SET pointId = ? WHERE key = ?', [
        demos.mcgyver.pointId,
        demos.mcgyver.key,
      ]);
    }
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

  it('schedules every trustee account and rejects ambiguous merchant routing', async () => {
    await run(
      `INSERT INTO BankAccount
       (orgId, reconciliationType, reconciliationFrequency, settlementAdviceFrequency, tag, balance, lastReconciledAt)
       SELECT orgId, 'AUTO', '7 * * * *', '8 * * * *', 'SECOND', 0, CURRENT_TIMESTAMP
       FROM BankAccount WHERE id = ?`,
      [trusteeAccountId],
    );
    const [secondAccount] = await sql<{ id: number }>('SELECT id FROM BankAccount WHERE tag = ?', [
      'SECOND',
    ]);
    await run(
      `INSERT INTO Trusteeship (serviceId, trusteeId, bankAccountId)
       SELECT serviceId, trusteeId, ? FROM Trusteeship WHERE bankAccountId = ? LIMIT 1`,
      [secondAccount.id, trusteeAccountId],
    );
    try {
      const due = await rpc<Array<{ type: string; bankAccountId?: number }>>({
        action: 'selectDue',
        scheduledAt: '2040-01-01T00:07:00.000Z',
      });
      if (!due.body.ok) throw new Error(due.body.error);
      expect(due.body.result).toContainEqual(
        expect.objectContaining({ type: 'reconcile-trustee', bankAccountId: secondAccount.id }),
      );

      const next = await rpc<string>({
        action: 'selectNext',
        from: '2040-01-01T00:01:00.000Z',
      });
      if (!next.body.ok) throw new Error(next.body.error);
      expect(next.body.result).toBe('2040-01-01T00:07:00.000Z');

      const ambiguous = await rpc(
        {
          action: 'resolveMerchantAccount',
          merchantId: demos.mcgyver.merchantId,
        },
        true,
      );
      expect(ambiguous.response.status).toBe(500);
      if (ambiguous.body.ok) throw new Error('Ambiguous merchant account unexpectedly resolved');
      expect(ambiguous.body.error).toContain('exactly one trustee bank account; found 2');
    } finally {
      await run('DELETE FROM Trusteeship WHERE bankAccountId = ?', [secondAccount.id]);
      await run('DELETE FROM BankAccount WHERE id = ?', [secondAccount.id]);
    }
  });

  it('deduplicates duplicate dispatcher invocations by database job and child ID', async () => {
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'simulate-merchant-remittance', merchantId: demos.mcgyver.merchantId },
      scheduledAt: '2027-01-01T00:00:42.000Z',
      key: 'inbound-MCG',
      repeat: 2,
      concurrent: true,
    });
    if (!body.ok) throw new Error(body.error);
    expect(body.result.jobId).toBe(`sj-v1-inbound-${demos.mcgyver.merchantId}-202701010000`);
    const [count] = await sql<{ count: number }>(
      'SELECT COUNT(*) AS count FROM ScheduledJobRun WHERE id = ?',
      [body.result.jobId],
    );
    expect(count.count).toBe(1);
    await run("UPDATE ScheduledJobRun SET status = 'COMPLETED' WHERE id = ?", [body.result.jobId]);
  });

  it('rejects invalid persisted plans without overwriting them', async () => {
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'simulate-trustee-settlement', bankAccountId: trusteeAccountId },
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
    await run("UPDATE ScheduledJobRun SET status = 'COMPLETED' WHERE id = ?", [body.result.jobId]);
  });

  it('completes a zero-work job only after verifying the empty persisted plan', async () => {
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'simulate-merchant-remittance', merchantId: demos.chris.merchantId },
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

  it('executes a persisted job through the real local Workflow binding', async () => {
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'simulate-merchant-remittance', merchantId: demos.chris.merchantId },
      scheduledAt: '2027-01-01T00:04:00.000Z',
      key: 'workflow-inbound-CHRIS',
    });
    if (!body.ok) throw new Error(body.error);

    const created = await rpc<{ id: string }>({
      action: 'workflowCreate',
      jobId: body.result.jobId,
    });
    if (!created.body.ok) throw new Error(created.body.error);
    expect(created.body.result.id).toBe(body.result.jobId);

    const completed = await waitForWorkflow(body.result.jobId);
    expect(completed.output).toEqual({
      jobId: body.result.jobId,
      status: 'COMPLETED',
    });
    const [job] = await sql<{ status: string; resultKey: string }>(
      'SELECT status, resultKey FROM ScheduledJobRun WHERE id = ?',
      [body.result.jobId],
    );
    expect(job).toEqual({ status: 'COMPLETED', resultKey: 'credits:0' });
  });

  it('completes empty settlement issuance without creating an empty PAY', async () => {
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'issue-trustee-settlements', bankAccountId: trusteeAccountId },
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
       VALUES (?, ?, 12345, 12345, 1, ?, ?, ?, ?, ?, 'ISSUED', 'SCHEDULED_ROTATION')`,
      [
        'REM-KUL-MCG-7000001-V0',
        demos.mcgyver.merchantId,
        '2027-01-01T00:00:00.000Z',
        '2027-01-02T00:00:00.000Z',
        '2027-01-01T00:00:00.000Z',
        '2027-01-01T00:00:00.000Z',
        '2027-01-01T00:00:00.000Z',
      ],
    );
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'simulate-merchant-remittance', merchantId: demos.mcgyver.merchantId },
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
      input: { type: 'rotate-acknowledgement', partnershipId: demos.mcgyver.partnershipId },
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
      "SELECT COUNT(*) AS count FROM Acknowledgement WHERE partnershipId = ? AND status = 'OPEN'",
      [demos.mcgyver.partnershipId],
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
         VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, 'CLOSED', 'SCHEDULED_ROTATION')`,
        [
          tag,
          demos.besco.merchantId,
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
      input: { type: 'issue-merchant-remittance', merchantId: demos.besco.merchantId },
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
        merchantId: demos.mcgyver.merchantId,
        partnershipId: demos.mcgyver.partnershipId,
        pointId: demos.mcgyver.pointId,
        amount: 100,
      },
      {
        remittance: 'REM-KUL-VERDANT-7300002-V0',
        acknowledgement: 'ACK-KUL-VERDANT-HOPE-WGATE-730000000002-V0',
        donation: 'DON-SETTLEMENT-WGATE',
        merchantId: demos.besco.merchantId,
        partnershipId: demos.besco.partnershipId,
        pointId: demos.besco.pointId,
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
      input: { type: 'issue-trustee-settlements', bankAccountId: trusteeAccountId },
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
      input: { type: 'simulate-trustee-settlement', bankAccountId: trusteeAccountId },
      scheduledAt: '2027-02-01T02:00:00.000Z',
      key: 'outbound-KULMBB',
    });
    if (!simulation.body.ok) throw new Error(simulation.body.error);
    await rpc({ action: 'prepare', jobId: simulation.body.result.jobId });
    await rpc({ action: 'execute', jobId: simulation.body.result.jobId, repeat: 2 });
    await rpc({ action: 'complete', jobId: simulation.body.result.jobId });

    const reconciliation = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: trusteeAccountId },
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
       VALUES (?, ?, 20000, 20000, 1, ?, ?, ?, ?, ?, 'ISSUED', 'SCHEDULED_ROTATION')`,
      [
        remittanceTag,
        demos.mcgyver.merchantId,
        timestamp,
        '2028-01-02T00:00:00.000Z',
        timestamp,
        timestamp,
        timestamp,
      ],
    );
    await run(
      `INSERT INTO Settlement
       (tag, trusteeAccountId, charityId, amount, balance, count, createdAt, dueBy, updatedAt, status)
       VALUES (?, ?, ?, 7000, 7000, 1, ?, ?, ?, 'SCHEDULED')`,
      [
        settlementTag,
        trusteeAccountId,
        demos.mcgyver.charityId,
        timestamp,
        '2028-01-02T00:00:00.000Z',
        timestamp,
      ],
    );
    await run(
      `INSERT INTO Credit (bankAccountId, amount, detailOne, createdAt, updatedAt)
       VALUES (?, 20000, ?, ?, ?)`,
      [trusteeAccountId, remittanceTag, timestamp, timestamp],
    );
    await run(
      `INSERT INTO Debit (bankAccountId, amount, detailOne, createdAt, updatedAt)
       VALUES (?, 7000, ?, ?, ?)`,
      [trusteeAccountId, settlementTag, timestamp, timestamp],
    );
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: trusteeAccountId },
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
    const combined = await rpc<{
      creditReconciliations: unknown[];
      debitReconciliations: unknown[];
    }>({ action: 'reconciliationRead', tag: plan.reconciliation.tag });
    if (!combined.body.ok) throw new Error(combined.body.error);
    expect(combined.body.result.creditReconciliations).toHaveLength(1);
    expect(combined.body.result.debitReconciliations).toHaveLength(1);
  });

  it('scopes reconciliation to the trustee bank account', async () => {
    const timestamp = '2031-06-01T03:00:00.000Z';
    const remittanceTag = 'REM-KUL-MCG-7310001-V0';
    const settlementTag = 'ADV-KUL-TLF-7310001-V0';

    await run(
      `INSERT INTO BankAccount
       (orgId, reconciliationType, reconciliationFrequency, settlementAdviceFrequency, tag, balance, lastReconciledAt)
       SELECT orgId, 'AUTO', '0 0 * * *', '0 1 * * *', 'ISOLATED', 50000, CURRENT_TIMESTAMP
       FROM BankAccount WHERE id = ?`,
      [trusteeAccountId],
    );
    const [isolatedAccount] = await sql<{ id: number }>('SELECT id FROM BankAccount WHERE tag = ?', [
      'ISOLATED',
    ]);
    await run(
      `INSERT INTO Service (distributorId, vendorId, currency, tag, tagVersion)
       SELECT distributorId, vendorId, currency, 'ISO', 0 FROM Service WHERE id = 1`,
    );
    await run(
      `INSERT INTO Trusteeship (serviceId, trusteeId, bankAccountId)
       SELECT s.id, t.trusteeId, ?
       FROM Service s, Trusteeship t
       WHERE s.tag = 'ISO' AND t.bankAccountId = ?`,
      [isolatedAccount.id, trusteeAccountId],
    );

    await run(
      `INSERT INTO Remittance
       (tag, merchantId, amount, balance, count, closedBy, dueBy, createdAt, updatedAt, issuedAt, status, openReason)
       VALUES (?, ?, 20000, 20000, 1, ?, ?, ?, ?, ?, 'ISSUED', 'SCHEDULED_ROTATION')`,
      [
        remittanceTag,
        demos.mcgyver.merchantId,
        timestamp,
        '2031-06-02T00:00:00.000Z',
        timestamp,
        timestamp,
        timestamp,
      ],
    );
    await run(
      `INSERT INTO Settlement
       (tag, trusteeAccountId, charityId, amount, balance, count, createdAt, dueBy, updatedAt, status)
       VALUES (?, ?, ?, 7000, 7000, 1, ?, ?, ?, 'SCHEDULED')`,
      [
        settlementTag,
        trusteeAccountId,
        demos.mcgyver.charityId,
        timestamp,
        '2031-06-02T00:00:00.000Z',
        timestamp,
      ],
    );
    await run(
      `INSERT INTO Credit (bankAccountId, amount, detailOne, createdAt, updatedAt)
       VALUES (?, 20000, ?, ?, ?), (?, 20000, ?, ?, ?)`,
      [
        trusteeAccountId,
        remittanceTag,
        timestamp,
        timestamp,
        isolatedAccount.id,
        remittanceTag,
        timestamp,
        timestamp,
      ],
    );
    await run(
      `INSERT INTO Debit (bankAccountId, amount, detailOne, createdAt, updatedAt)
       VALUES (?, 7000, ?, ?, ?), (?, 7000, ?, ?, ?)`,
      [
        trusteeAccountId,
        settlementTag,
        timestamp,
        timestamp,
        isolatedAccount.id,
        settlementTag,
        timestamp,
        timestamp,
      ],
    );

    const [primaryOpening] = await sql<{ balance: number }>(
      'SELECT balance FROM BankAccount WHERE id = ?',
      [trusteeAccountId],
    );

    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: trusteeAccountId },
      scheduledAt: timestamp,
      key: 'reconciliation-KULMBB-scoped',
    });
    if (!body.ok) throw new Error(body.error);
    await rpc({ action: 'prepare', jobId: body.result.jobId });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'header' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'credits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'debits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'advices' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'complete' });

    const credits = await sql<{ bankAccountId: number; status: string }>(
      `SELECT bankAccountId, status FROM Credit WHERE detailOne = ? ORDER BY bankAccountId`,
      [remittanceTag],
    );
    expect(credits).toEqual([
      expect.objectContaining({ bankAccountId: trusteeAccountId, status: 'RECONCILED' }),
      expect.objectContaining({ bankAccountId: isolatedAccount.id, status: 'UNRECONCILED' }),
    ]);

    const debits = await sql<{ bankAccountId: number; status: string }>(
      `SELECT bankAccountId, status FROM Debit WHERE detailOne = ? ORDER BY bankAccountId`,
      [settlementTag],
    );
    expect(debits).toEqual([
      expect.objectContaining({ bankAccountId: trusteeAccountId, status: 'RECONCILED' }),
      expect.objectContaining({ bankAccountId: isolatedAccount.id, status: 'UNRECONCILED' }),
    ]);

    const [primaryClosing] = await sql<{ balance: number }>(
      'SELECT balance FROM BankAccount WHERE id = ?',
      [trusteeAccountId],
    );
    const [isolatedBalance] = await sql<{ balance: number }>(
      'SELECT balance FROM BankAccount WHERE id = ?',
      [isolatedAccount.id],
    );
    expect(primaryClosing.balance).toBe(primaryOpening.balance + 13_000);
    expect(isolatedBalance.balance).toBe(50_000);

    const [remittance] = await sql<{ status: string }>(
      'SELECT status FROM Remittance WHERE tag = ?',
      [remittanceTag],
    );
    expect(remittance.status).toBe('RECEIVED');

    const isolatedRun = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: isolatedAccount.id },
      scheduledAt: '2031-06-01T04:00:00.000Z',
      key: 'reconciliation-ISOLATED-scoped',
    });
    if (!isolatedRun.body.ok) throw new Error(isolatedRun.body.error);
    const isolatedPrepared = await rpc<{
      type: string;
      reconciliation: {
        credits: { advices: unknown[]; matched: unknown[]; unmatched: number[] };
        debits: { advices: unknown[]; matched: unknown[]; unmatched: number[] };
      };
    }>({ action: 'prepare', jobId: isolatedRun.body.result.jobId });
    if (!isolatedPrepared.body.ok) throw new Error(isolatedPrepared.body.error);
    expect(isolatedPrepared.body.result.reconciliation.credits.advices).toHaveLength(0);
    expect(isolatedPrepared.body.result.reconciliation.debits.advices).toHaveLength(0);
    expect(isolatedPrepared.body.result.reconciliation.credits.matched).toHaveLength(0);
    expect(isolatedPrepared.body.result.reconciliation.debits.matched).toHaveLength(0);
    expect(isolatedPrepared.body.result.reconciliation.credits.unmatched).toHaveLength(1);
    expect(isolatedPrepared.body.result.reconciliation.debits.unmatched).toHaveLength(1);
  });

  it('rejects overpayment and accepts partial remittance credits', async () => {
    const timestamp = '2032-01-01T03:00:00.000Z';
    const dueBy = '2032-01-02T00:00:00.000Z';
    const overpayRemittance = 'REM-KUL-MCG-7320001-V0';
    const partialRemittance = 'REM-KUL-MCG-7320002-V0';

    for (const [remittanceTag, acknowledgementTag, donationTag, amount] of [
      [overpayRemittance, 'ACK-KUL-MCG-OVERPAY-732000000001-V0', 'DON-OVERPAY-CREDIT', 10_000],
      [partialRemittance, 'ACK-KUL-MCG-PARTIAL-732000000002-V0', 'DON-PARTIAL-CREDIT', 10_000],
    ] as const) {
      await run(
        `INSERT INTO Remittance
         (tag, merchantId, amount, balance, count, closedBy, dueBy, createdAt, updatedAt, issuedAt, status, openReason)
         VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, 'ISSUED', 'SCHEDULED_ROTATION')`,
        [
          remittanceTag,
          demos.mcgyver.merchantId,
          amount,
          amount,
          timestamp,
          dueBy,
          timestamp,
          timestamp,
          timestamp,
        ],
      );
      await run(
        `INSERT INTO Acknowledgement
         (tag, partnershipId, remittanceTag, amount, count, closedBy, createdAt, updatedAt, closedAt, status, openReason, closeReason)
         VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, 'CLOSED', 'SCHEDULED_ROTATION', 'SCHEDULED_ROTATION')`,
        [
          acknowledgementTag,
          demos.mcgyver.partnershipId,
          remittanceTag,
          amount,
          timestamp,
          timestamp,
          timestamp,
          timestamp,
        ],
      );
      await run(
        `INSERT INTO Donation
         (tag, partnershipId, pointId, acknowledgementTag, currency, amount, createdAt, issuedAt, dueRemit, dueRelease, status)
         VALUES (?, ?, ?, ?, 'MYR', ?, ?, ?, ?, ?, 'ACKNOWLEDGED')`,
        [
          donationTag,
          demos.mcgyver.partnershipId,
          demos.mcgyver.pointId,
          acknowledgementTag,
          amount,
          timestamp,
          timestamp,
          timestamp,
          dueBy,
        ],
      );
    }

    await run(
      `INSERT INTO Credit (bankAccountId, amount, detailOne, createdAt, updatedAt)
       VALUES (?, 15000, ?, ?, ?)`,
      [trusteeAccountId, overpayRemittance, timestamp, timestamp],
    );
    await run(
      `INSERT INTO Credit (bankAccountId, amount, detailOne, createdAt, updatedAt)
       VALUES (?, 6000, ?, ?, ?), (?, 4000, ?, ?, ?)`,
      [
        trusteeAccountId,
        partialRemittance,
        timestamp,
        timestamp,
        trusteeAccountId,
        partialRemittance,
        '2032-01-01T03:01:00.000Z',
        '2032-01-01T03:01:00.000Z',
      ],
    );

    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: trusteeAccountId },
      scheduledAt: timestamp,
      key: 'reconciliation-KULMBB-overpay-credit',
    });
    if (!body.ok) throw new Error(body.error);
    await rpc({ action: 'prepare', jobId: body.result.jobId });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'header' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'credits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'debits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'advices' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'complete' });

    const [overpayCredit] = await sql<{ status: string; matchAttemptCount: number }>(
      `SELECT status, matchAttemptCount FROM Credit WHERE detailOne = ?`,
      [overpayRemittance],
    );
    const [overpayRemittanceRow] = await sql<{ balance: number; status: string }>(
      'SELECT balance, status FROM Remittance WHERE tag = ?',
      [overpayRemittance],
    );
    const [overpayDonation] = await sql<{ status: string }>(
      'SELECT status FROM Donation WHERE tag = ?',
      ['DON-OVERPAY-CREDIT'],
    );
    const [partialRemittanceRow] = await sql<{ balance: number; status: string }>(
      'SELECT balance, status FROM Remittance WHERE tag = ?',
      [partialRemittance],
    );
    const [partialDonation] = await sql<{ status: string; remittedAt: string | null }>(
      'SELECT status, remittedAt FROM Donation WHERE tag = ?',
      ['DON-PARTIAL-CREDIT'],
    );
    const [partialCredits] = await sql<{ count: number }>(
      `SELECT COUNT(*) AS count FROM Credit
       WHERE detailOne = ? AND status = 'RECONCILED'`,
      [partialRemittance],
    );

    expect(overpayCredit).toEqual({ status: 'UNRECONCILED', matchAttemptCount: 1 });
    expect(overpayRemittanceRow).toEqual({ balance: 10_000, status: 'ISSUED' });
    expect(overpayDonation.status).toBe('ACKNOWLEDGED');
    expect(partialCredits.count).toBe(2);
    expect(partialRemittanceRow).toEqual({ balance: 0, status: 'RECEIVED' });
    expect(partialDonation.status).toBe('REMITTED');
    expect(partialDonation.remittedAt).toMatch(/^2032-01-01T03:01:00\.000/);
  });

  it('rejects overpayment and accepts partial settlement debits', async () => {
    const timestamp = '2032-02-01T03:00:00.000Z';
    const dueBy = '2032-02-02T00:00:00.000Z';
    const overpaySettlement = 'ADV-KUL-TLF-7321001-V0';
    const partialSettlement = 'ADV-KUL-TLF-7321002-V0';

    for (const [settlementTag, remittanceTag, acknowledgementTag, donationTag, amount] of [
      [
        overpaySettlement,
        'REM-KUL-MCG-OVERPAY-DEBIT-7321001-V0',
        'ACK-KUL-MCG-OVERPAY-DEBIT-732100000001-V0',
        'DON-OVERPAY-DEBIT',
        7_000,
      ],
      [
        partialSettlement,
        'REM-KUL-MCG-PARTIAL-DEBIT-7321002-V0',
        'ACK-KUL-MCG-PARTIAL-DEBIT-732100000002-V0',
        'DON-PARTIAL-DEBIT',
        7_000,
      ],
    ] as const) {
      await run(
        `INSERT INTO Remittance
         (tag, merchantId, amount, balance, count, closedBy, dueBy, createdAt, updatedAt, issuedAt, receivedAt, status, openReason, closeReason)
         VALUES (?, ?, ?, 0, 1, ?, ?, ?, ?, ?, ?, 'RECEIVED', 'SCHEDULED_ROTATION', 'SCHEDULED_ROTATION')`,
        [
          remittanceTag,
          demos.mcgyver.merchantId,
          amount,
          timestamp,
          dueBy,
          timestamp,
          timestamp,
          timestamp,
          timestamp,
        ],
      );
      await run(
        `INSERT INTO Acknowledgement
         (tag, partnershipId, remittanceTag, amount, count, closedBy, createdAt, updatedAt, closedAt, status, openReason, closeReason)
         VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, 'CLOSED', 'SCHEDULED_ROTATION', 'SCHEDULED_ROTATION')`,
        [
          acknowledgementTag,
          demos.mcgyver.partnershipId,
          remittanceTag,
          amount,
          timestamp,
          timestamp,
          timestamp,
          timestamp,
        ],
      );
      await run(
        `INSERT INTO Settlement
         (tag, trusteeAccountId, charityId, amount, balance, count, createdAt, dueBy, updatedAt, status)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, 'SCHEDULED')`,
        [
          settlementTag,
          trusteeAccountId,
          demos.mcgyver.charityId,
          amount,
          amount,
          timestamp,
          dueBy,
          timestamp,
        ],
      );
      await run(
        `INSERT INTO Donation
         (tag, partnershipId, pointId, acknowledgementTag, currency, amount, createdAt, issuedAt, dueRemit, dueRelease, settlementTag, status)
         VALUES (?, ?, ?, ?, 'MYR', ?, ?, ?, ?, ?, ?, 'SCHEDULED')`,
        [
          donationTag,
          demos.mcgyver.partnershipId,
          demos.mcgyver.pointId,
          acknowledgementTag,
          amount,
          timestamp,
          timestamp,
          timestamp,
          dueBy,
          settlementTag,
        ],
      );
    }

    await run(
      `INSERT INTO Debit (bankAccountId, amount, detailOne, createdAt, updatedAt)
       VALUES (?, 10000, ?, ?, ?)`,
      [trusteeAccountId, overpaySettlement, timestamp, timestamp],
    );
    await run(
      `INSERT INTO Debit (bankAccountId, amount, detailOne, createdAt, updatedAt)
       VALUES (?, 4000, ?, ?, ?), (?, 3000, ?, ?, ?)`,
      [
        trusteeAccountId,
        partialSettlement,
        timestamp,
        timestamp,
        trusteeAccountId,
        partialSettlement,
        '2032-02-01T03:01:00.000Z',
        '2032-02-01T03:01:00.000Z',
      ],
    );

    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: trusteeAccountId },
      scheduledAt: timestamp,
      key: 'reconciliation-KULMBB-overpay-debit',
    });
    if (!body.ok) throw new Error(body.error);
    await rpc({ action: 'prepare', jobId: body.result.jobId });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'header' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'credits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'debits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'advices' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'complete' });

    const [overpayDebit] = await sql<{ status: string; matchAttemptCount: number }>(
      `SELECT status, matchAttemptCount FROM Debit WHERE detailOne = ?`,
      [overpaySettlement],
    );
    const [overpaySettlementRow] = await sql<{ balance: number; status: string }>(
      'SELECT balance, status FROM Settlement WHERE tag = ?',
      [overpaySettlement],
    );
    const [overpayDonation] = await sql<{ status: string }>(
      'SELECT status FROM Donation WHERE tag = ?',
      ['DON-OVERPAY-DEBIT'],
    );
    const [partialSettlementRow] = await sql<{ balance: number; status: string }>(
      'SELECT balance, status FROM Settlement WHERE tag = ?',
      [partialSettlement],
    );
    const [partialDonation] = await sql<{ status: string; releasedAt: string | null }>(
      'SELECT status, releasedAt FROM Donation WHERE tag = ?',
      ['DON-PARTIAL-DEBIT'],
    );
    const [partialDebits] = await sql<{ count: number }>(
      `SELECT COUNT(*) AS count FROM Debit
       WHERE detailOne = ? AND status = 'RECONCILED'`,
      [partialSettlement],
    );

    expect(overpayDebit).toEqual({ status: 'UNRECONCILED', matchAttemptCount: 1 });
    expect(overpaySettlementRow).toEqual({ balance: 7_000, status: 'SCHEDULED' });
    expect(overpayDonation.status).toBe('SCHEDULED');
    expect(partialDebits.count).toBe(2);
    expect(partialSettlementRow).toEqual({ balance: 0, status: 'RELEASED' });
    expect(partialDonation.status).toBe('RELEASED');
    expect(partialDonation.releasedAt).toMatch(/^2032-02-01T03:01:00\.000/);
  });

  it('only updates advices touched by matched bank entries in this run', async () => {
    const timestamp = '2032-02-15T03:00:00.000Z';
    const dueBy = '2032-02-01T00:00:00.000Z';
    const untouchedRemittance = 'REM-KUL-MCG-7330001-V0';
    const touchedRemittance = 'REM-KUL-MCG-7330002-V0';
    const untouchedSettlement = 'ADV-KUL-TLF-7330001-V0';
    const touchedSettlement = 'ADV-KUL-TLF-7330002-V0';

    for (const [remittanceTag, acknowledgementTag, donationTag] of [
      [
        untouchedRemittance,
        'ACK-KUL-MCG-UNTOUCHED-CREDIT-733000000001-V0',
        'DON-UNTOUCHED-CREDIT',
      ],
      [touchedRemittance, 'ACK-KUL-MCG-TOUCHED-CREDIT-733000000002-V0', 'DON-TOUCHED-CREDIT'],
    ] as const) {
      await run(
        `INSERT INTO Remittance
         (tag, merchantId, amount, balance, count, closedBy, dueBy, createdAt, updatedAt, issuedAt, status, openReason)
         VALUES (?, ?, 5000, 5000, 1, ?, ?, ?, ?, ?, 'ISSUED', 'SCHEDULED_ROTATION')`,
        [
          remittanceTag,
          demos.mcgyver.merchantId,
          timestamp,
          dueBy,
          timestamp,
          timestamp,
          timestamp,
        ],
      );
      await run(
        `INSERT INTO Acknowledgement
         (tag, partnershipId, remittanceTag, amount, count, closedBy, createdAt, updatedAt, closedAt, status, openReason, closeReason)
         VALUES (?, ?, ?, 5000, 1, ?, ?, ?, ?, 'CLOSED', 'SCHEDULED_ROTATION', 'SCHEDULED_ROTATION')`,
        [
          acknowledgementTag,
          demos.mcgyver.partnershipId,
          remittanceTag,
          timestamp,
          timestamp,
          timestamp,
          timestamp,
        ],
      );
      await run(
        `INSERT INTO Donation
         (tag, partnershipId, pointId, acknowledgementTag, currency, amount, createdAt, issuedAt, dueRemit, dueRelease, status)
         VALUES (?, ?, ?, ?, 'MYR', 5000, ?, ?, ?, ?, 'ACKNOWLEDGED')`,
        [
          donationTag,
          demos.mcgyver.partnershipId,
          demos.mcgyver.pointId,
          acknowledgementTag,
          timestamp,
          timestamp,
          timestamp,
          dueBy,
        ],
      );
    }

    for (const [settlementTag, remittanceTag, acknowledgementTag, donationTag] of [
      [
        untouchedSettlement,
        'REM-KUL-MCG-UNTOUCHED-DEBIT-7330001-V0',
        'ACK-KUL-MCG-UNTOUCHED-DEBIT-733000000001-V0',
        'DON-UNTOUCHED-DEBIT',
      ],
      [
        touchedSettlement,
        'REM-KUL-MCG-TOUCHED-DEBIT-7330002-V0',
        'ACK-KUL-MCG-TOUCHED-DEBIT-733000000002-V0',
        'DON-TOUCHED-DEBIT',
      ],
    ] as const) {
      await run(
        `INSERT INTO Remittance
         (tag, merchantId, amount, balance, count, closedBy, dueBy, createdAt, updatedAt, issuedAt, receivedAt, status, openReason, closeReason)
         VALUES (?, ?, 5000, 0, 1, ?, ?, ?, ?, ?, ?, 'RECEIVED', 'SCHEDULED_ROTATION', 'SCHEDULED_ROTATION')`,
        [
          remittanceTag,
          demos.mcgyver.merchantId,
          timestamp,
          dueBy,
          timestamp,
          timestamp,
          timestamp,
          timestamp,
        ],
      );
      await run(
        `INSERT INTO Acknowledgement
         (tag, partnershipId, remittanceTag, amount, count, closedBy, createdAt, updatedAt, closedAt, status, openReason, closeReason)
         VALUES (?, ?, ?, 5000, 1, ?, ?, ?, ?, 'CLOSED', 'SCHEDULED_ROTATION', 'SCHEDULED_ROTATION')`,
        [
          acknowledgementTag,
          demos.mcgyver.partnershipId,
          remittanceTag,
          timestamp,
          timestamp,
          timestamp,
          timestamp,
        ],
      );
      await run(
        `INSERT INTO Settlement
         (tag, trusteeAccountId, charityId, amount, balance, count, createdAt, dueBy, updatedAt, status)
         VALUES (?, ?, ?, 5000, 5000, 1, ?, ?, ?, 'SCHEDULED')`,
        [
          settlementTag,
          trusteeAccountId,
          demos.mcgyver.charityId,
          timestamp,
          dueBy,
          timestamp,
        ],
      );
      await run(
        `INSERT INTO Donation
         (tag, partnershipId, pointId, acknowledgementTag, currency, amount, createdAt, issuedAt, dueRemit, dueRelease, settlementTag, status)
         VALUES (?, ?, ?, ?, 'MYR', 5000, ?, ?, ?, ?, ?, 'SCHEDULED')`,
        [
          donationTag,
          demos.mcgyver.partnershipId,
          demos.mcgyver.pointId,
          acknowledgementTag,
          timestamp,
          timestamp,
          timestamp,
          dueBy,
          settlementTag,
        ],
      );
    }

    await run(
      `INSERT INTO Credit (bankAccountId, amount, detailOne, createdAt, updatedAt)
       VALUES (?, 5000, ?, ?, ?)`,
      [trusteeAccountId, touchedRemittance, timestamp, timestamp],
    );
    await run(
      `INSERT INTO Debit (bankAccountId, amount, detailOne, createdAt, updatedAt)
       VALUES (?, 5000, ?, ?, ?)`,
      [trusteeAccountId, touchedSettlement, timestamp, timestamp],
    );

    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: trusteeAccountId },
      scheduledAt: timestamp,
      key: 'reconciliation-KULMBB-touched-advices',
    });
    if (!body.ok) throw new Error(body.error);
    const prepared = await rpc<{
      reconciliation: {
        credits: { touchedAdviceTags: string[]; advices: Array<{ tag: string }> };
        debits: { touchedAdviceTags: string[]; advices: Array<{ tag: string }> };
      };
    }>({ action: 'prepare', jobId: body.result.jobId });
    if (!prepared.body.ok) throw new Error(prepared.body.error);
    expect(prepared.body.result.reconciliation.credits.touchedAdviceTags).toEqual([
      touchedRemittance,
    ]);
    expect(prepared.body.result.reconciliation.debits.touchedAdviceTags).toEqual([touchedSettlement]);
    expect(prepared.body.result.reconciliation.credits.advices.map(({ tag }) => tag)).toEqual(
      expect.arrayContaining([untouchedRemittance, touchedRemittance]),
    );
    expect(prepared.body.result.reconciliation.debits.advices.map(({ tag }) => tag)).toEqual(
      expect.arrayContaining([untouchedSettlement, touchedSettlement]),
    );

    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'header' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'credits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'debits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'advices' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'complete' });

    const [untouchedRemittanceRow] = await sql<{
      status: string;
      lastReconciliationTag: string | null;
    }>(
      'SELECT status, lastReconciliationTag FROM Remittance WHERE tag = ?',
      [untouchedRemittance],
    );
    const [untouchedCreditDonation] = await sql<{ status: string }>(
      'SELECT status FROM Donation WHERE tag = ?',
      ['DON-UNTOUCHED-CREDIT'],
    );
    const [untouchedSettlementRow] = await sql<{
      status: string;
      lastReconciliationTag: string | null;
    }>(
      'SELECT status, lastReconciliationTag FROM Settlement WHERE tag = ?',
      [untouchedSettlement],
    );
    const [untouchedDebitDonation] = await sql<{ status: string }>(
      'SELECT status FROM Donation WHERE tag = ?',
      ['DON-UNTOUCHED-DEBIT'],
    );
    const [touchedRemittanceRow] = await sql<{
      status: string;
      lastReconciliationTag: string | null;
    }>(
      'SELECT status, lastReconciliationTag FROM Remittance WHERE tag = ?',
      [touchedRemittance],
    );
    const [touchedCreditDonation] = await sql<{ status: string }>(
      'SELECT status FROM Donation WHERE tag = ?',
      ['DON-TOUCHED-CREDIT'],
    );
    const [touchedSettlementRow] = await sql<{
      status: string;
      lastReconciliationTag: string | null;
    }>(
      'SELECT status, lastReconciliationTag FROM Settlement WHERE tag = ?',
      [touchedSettlement],
    );
    const [touchedDebitDonation] = await sql<{ status: string }>(
      'SELECT status FROM Donation WHERE tag = ?',
      ['DON-TOUCHED-DEBIT'],
    );

    expect(untouchedRemittanceRow).toEqual({ status: 'ISSUED', lastReconciliationTag: null });
    expect(untouchedCreditDonation.status).toBe('ACKNOWLEDGED');
    expect(untouchedSettlementRow).toEqual({ status: 'SCHEDULED', lastReconciliationTag: null });
    expect(untouchedDebitDonation.status).toBe('SCHEDULED');
    expect(touchedRemittanceRow.status).toBe('RECEIVED');
    expect(touchedRemittanceRow.lastReconciliationTag).toMatch(/^REC-/);
    expect(touchedCreditDonation.status).toBe('REMITTED');
    expect(touchedSettlementRow.status).toBe('RELEASED');
    expect(touchedSettlementRow.lastReconciliationTag).toMatch(/^REC-/);
    expect(touchedDebitDonation.status).toBe('RELEASED');
  });

  it('marks failed auto-match UNMATCHED after five reconciliation attempts', async () => {
    const timestamp = '2032-03-01T03:00:00.000Z';
    const dueBy = '2032-03-02T00:00:00.000Z';
    const overpayRemittance = 'REM-KUL-MCG-7322001-V0';

    await run(
      `INSERT INTO Remittance
       (tag, merchantId, amount, balance, count, closedBy, dueBy, createdAt, updatedAt, issuedAt, status, openReason)
       VALUES (?, ?, 10000, 10000, 1, ?, ?, ?, ?, ?, 'ISSUED', 'SCHEDULED_ROTATION')`,
      [
        overpayRemittance,
        demos.mcgyver.merchantId,
        timestamp,
        dueBy,
        timestamp,
        timestamp,
        timestamp,
      ],
    );
    await run(
      `INSERT INTO Credit (bankAccountId, amount, detailOne, matchAttemptCount, createdAt, updatedAt)
       VALUES (?, 15000, ?, 4, ?, ?)`,
      [trusteeAccountId, overpayRemittance, timestamp, timestamp],
    );

    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: trusteeAccountId },
      scheduledAt: timestamp,
      key: 'reconciliation-KULMBB-overpay-terminal',
    });
    if (!body.ok) throw new Error(body.error);
    await rpc({ action: 'prepare', jobId: body.result.jobId });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'header' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'credits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'debits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'advices' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'complete' });

    const [overpayCredit] = await sql<{ status: string; matchAttemptCount: number }>(
      `SELECT status, matchAttemptCount FROM Credit WHERE detailOne = ?`,
      [overpayRemittance],
    );
    expect(overpayCredit).toEqual({ status: 'UNMATCHED', matchAttemptCount: 5 });
  });

  it('skips auto-match for MANUAL reconciliation accounts', async () => {
    const timestamp = '2032-04-01T03:00:00.000Z';
    const dueBy = '2032-04-02T00:00:00.000Z';
    const remittanceTag = 'REM-KUL-MCG-7323001-V0';

    await run(`UPDATE BankAccount SET reconciliationType = 'MANUAL' WHERE id = ?`, [
      trusteeAccountId,
    ]);
    await run(
      `INSERT INTO Remittance
       (tag, merchantId, amount, balance, count, closedBy, dueBy, createdAt, updatedAt, issuedAt, status, openReason)
       VALUES (?, ?, 10000, 10000, 1, ?, ?, ?, ?, ?, 'ISSUED', 'SCHEDULED_ROTATION')`,
      [
        remittanceTag,
        demos.mcgyver.merchantId,
        timestamp,
        dueBy,
        timestamp,
        timestamp,
        timestamp,
      ],
    );
    await run(
      `INSERT INTO Credit (bankAccountId, amount, detailOne, createdAt, updatedAt)
       VALUES (?, 10000, ?, ?, ?)`,
      [trusteeAccountId, remittanceTag, timestamp, timestamp],
    );

    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: trusteeAccountId },
      scheduledAt: timestamp,
      key: 'reconciliation-KULMBB-manual',
    });
    if (!body.ok) throw new Error(body.error);
    const prepared = await rpc<{
      reconciliation: {
        credits: { matched: unknown[]; unmatched: number[]; terminalUnmatched: number[] };
      };
    }>({ action: 'prepare', jobId: body.result.jobId });
    if (!prepared.body.ok) throw new Error(prepared.body.error);
    expect(prepared.body.result.reconciliation.credits.matched).toHaveLength(0);
    expect(prepared.body.result.reconciliation.credits.unmatched).toHaveLength(0);
    expect(prepared.body.result.reconciliation.credits.terminalUnmatched).toHaveLength(0);

    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'header' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'credits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'debits' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'advices' });
    await rpc({ action: 'reconciliation', jobId: body.result.jobId, phase: 'complete' });

    const [credit] = await sql<{ status: string; matchAttemptCount: number }>(
      `SELECT status, matchAttemptCount FROM Credit WHERE detailOne = ?`,
      [remittanceTag],
    );
    expect(credit).toEqual({ status: 'UNRECONCILED', matchAttemptCount: 0 });

    await run(`UPDATE BankAccount SET reconciliationType = 'AUTO' WHERE id = ?`, [
      trusteeAccountId,
    ]);
  });

  it('prevents a stale reconciliation from overwriting a newer bank balance', async () => {
    await run(
      `UPDATE BankAccount SET balance = 999999, lastReconciliationTag = 'REC-NEWER',
       lastReconciliationAt = '2030-01-01T00:00:00.000Z' WHERE id = ?`,
      [trusteeAccountId],
    );
    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: trusteeAccountId },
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
    }>(
      'SELECT balance, lastReconciliationTag, lastReconciliationAt FROM BankAccount WHERE id = ?',
      [trusteeAccountId],
    );
    expect(account.balance).toBe(999_999);
    expect(account.lastReconciliationTag).toBe('REC-NEWER');
    expect(account.lastReconciliationAt).toBe('2030-01-01T00:00:00.000Z');
    await run(`UPDATE ScheduledJobRun SET status = 'COMPLETED', completedAt = CURRENT_TIMESTAMP WHERE id = ?`, [
      body.result.jobId,
    ]);
    await run(`UPDATE ReconciliationRun SET status = 'COMPLETED', completedAt = CURRENT_TIMESTAMP WHERE jobId = ?`, [
      body.result.jobId,
    ]);
  });

  it('runs overdue remittance collection with preliminary reconciliation and supplementary notice', async () => {
    const timestamp = '2035-05-01T12:00:00.000Z';
    const dueBy = '2035-04-01T00:00:00.000Z';
    const remittanceTag = 'REM-KUL-MCG-7340001-V0';
    const acknowledgementTag = 'ACK-KUL-MCG-OVERDUE-734000000001-V0';

    await run(
      `INSERT INTO Remittance
       (tag, merchantId, amount, balance, count, closedBy, dueBy, createdAt, updatedAt, issuedAt, status, openReason)
       VALUES (?, ?, 8000, 8000, 1, ?, ?, ?, ?, ?, 'ISSUED', 'SCHEDULED_ROTATION')`,
      [
        remittanceTag,
        demos.mcgyver.merchantId,
        timestamp,
        dueBy,
        timestamp,
        timestamp,
        timestamp,
      ],
    );
    await run(
      `INSERT INTO Acknowledgement
       (tag, partnershipId, remittanceTag, amount, count, closedBy, createdAt, updatedAt, closedAt, status, openReason, closeReason)
       VALUES (?, ?, ?, 8000, 1, ?, ?, ?, ?, 'CLOSED', 'SCHEDULED_ROTATION', 'SCHEDULED_ROTATION')`,
      [
        acknowledgementTag,
        demos.mcgyver.partnershipId,
        remittanceTag,
        timestamp,
        timestamp,
        timestamp,
        timestamp,
      ],
    );
    await run(
      `INSERT INTO Donation
       (tag, partnershipId, pointId, acknowledgementTag, currency, amount, createdAt, issuedAt, dueRemit, dueRelease, status)
       VALUES ('DON-OVERDUE-COLLECT', ?, ?, ?, 'MYR', 8000, ?, ?, ?, ?, 'ACKNOWLEDGED')`,
      [
        demos.mcgyver.partnershipId,
        demos.mcgyver.pointId,
        acknowledgementTag,
        timestamp,
        timestamp,
        timestamp,
        dueBy,
      ],
    );

    const { body } = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'collect-overdue-remittances', merchantId: demos.mcgyver.merchantId },
      scheduledAt: timestamp,
      key: 'collect-MCG-overdue',
    });
    if (!body.ok) throw new Error(body.error);
    const prepared = await rpc<{
      overdueRemittanceTags: string[];
      preliminaryReconciliation: { reconciliation: { tag: string } };
    }>({ action: 'prepare', jobId: body.result.jobId });
    if (!prepared.body.ok) throw new Error(prepared.body.error);
    expect(prepared.body.result.overdueRemittanceTags).toContain(remittanceTag);

    await rpc({ action: 'pipeline', jobId: body.result.jobId, phase: 'header' });
    await rpc({ action: 'pipeline', jobId: body.result.jobId, phase: 'credits' });
    await rpc({ action: 'pipeline', jobId: body.result.jobId, phase: 'debits' });
    await rpc({ action: 'pipeline', jobId: body.result.jobId, phase: 'advices' });
    await rpc({ action: 'pipeline', jobId: body.result.jobId, phase: 'preliminary-finalize' });
    await rpc({ action: 'pipeline', jobId: body.result.jobId, phase: 'mark-overdue' });
    await rpc({ action: 'pipeline', jobId: body.result.jobId, phase: 'complete-pipeline' });

    const [remittance] = await sql<{
      status: string;
      lastReconciliationTag: string | null;
    }>('SELECT status, lastReconciliationTag FROM Remittance WHERE tag = ?', [remittanceTag]);
    const [donation] = await sql<{ status: string }>(
      'SELECT status FROM Donation WHERE tag = ?',
      ['DON-OVERDUE-COLLECT'],
    );
    const [supplementary] = await sql<{ tag: string; balance: number }>(
      'SELECT tag, balance FROM RemittanceSupplementary WHERE remittanceTag = ?',
      [remittanceTag],
    );

    expect(remittance.status).toBe('DELAYED');
    expect(remittance.lastReconciliationTag).toBeNull();
    expect(donation.status).toBe('DELAYED');
    expect(supplementary.balance).toBe(8000);
    expect(supplementary.tag).toMatch(/^RMD-REM-KUL-MCG-7340001-V0-/);
  });

  it('serializes reconciliation per bank account at prepare and dispatch', async () => {
    const newerAt = '2035-01-01T05:00:00.000Z';
    const olderAt = '2035-01-01T04:00:00.000Z';

    await run(
      `UPDATE ScheduledJobRun SET status = 'COMPLETED'
       WHERE type = 'RECONCILIATION' AND entityKey = ? AND status IN ('RUNNING', 'VERIFYING')`,
      [String(trusteeAccountId)],
    );

    await run(
      `INSERT INTO BankAccount
       (orgId, reconciliationType, reconciliationFrequency, settlementAdviceFrequency, overdueSettlementFrequency, tag, balance, lastReconciledAt)
       SELECT orgId, 'AUTO', '0 0 * * *', '0 1 * * *', '0 3 * * *', 'SECOND', 0, CURRENT_TIMESTAMP
       FROM BankAccount WHERE id = ?`,
      [trusteeAccountId],
    );
    const [secondAccount] = await sql<{ id: number }>('SELECT id FROM BankAccount WHERE tag = ?', [
      'SECOND',
    ]);
    await run(
      `INSERT INTO Trusteeship (serviceId, trusteeId, bankAccountId)
       SELECT serviceId, trusteeId, ? FROM Trusteeship WHERE bankAccountId = ? LIMIT 1`,
      [secondAccount.id, trusteeAccountId],
    );

    try {
      const newer = await rpc<{ jobId: string }>({
        action: 'discover',
        input: { type: 'reconcile-trustee', bankAccountId: trusteeAccountId },
        scheduledAt: newerAt,
        key: 'reconciliation-KULMBB-serial-newer',
      });
      if (!newer.body.ok) throw new Error(newer.body.error);
      await rpc({ action: 'prepare', jobId: newer.body.result.jobId });
      await rpc({ action: 'reconciliation', jobId: newer.body.result.jobId, phase: 'header' });

      const [running] = await sql<{ status: string }>(
        'SELECT status FROM ScheduledJobRun WHERE id = ?',
        [newer.body.result.jobId],
      );
      expect(running.status).toBe('RUNNING');

      const older = await rpc<{ jobId: string }>({
        action: 'discover',
        input: { type: 'reconcile-trustee', bankAccountId: trusteeAccountId },
        scheduledAt: olderAt,
        key: 'reconciliation-KULMBB-serial-older',
      });
      if (!older.body.ok) throw new Error(older.body.error);
      const blocked = await rpc({ action: 'prepare', jobId: older.body.result.jobId }, true);
      expect(blocked.response.status).toBe(500);
      if (blocked.body.ok) throw new Error('Older reconciliation unexpectedly prepared');
      expect(blocked.body.error).toContain('Active reconciliation job');
      expect(blocked.body.error).toContain(newer.body.result.jobId);

      const dispatchable = await rpc<
        Array<{ id: string; type: string; entityKey: string; status: string }>
      >({ action: 'recoverableForDispatch' });
      if (!dispatchable.body.ok) throw new Error(dispatchable.body.error);
      expect(dispatchable.body.result).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: newer.body.result.jobId,
            type: 'RECONCILIATION',
            entityKey: String(trusteeAccountId),
            status: 'RUNNING',
          }),
        ]),
      );
      expect(dispatchable.body.result.map(({ id }) => id)).not.toContain(older.body.result.jobId);

      const parallel = await rpc<{ jobId: string }>({
        action: 'discover',
        input: { type: 'reconcile-trustee', bankAccountId: secondAccount.id },
        scheduledAt: newerAt,
        key: 'reconciliation-SECOND-serial',
      });
      if (!parallel.body.ok) throw new Error(parallel.body.error);
      const parallelPrepared = await rpc({
        action: 'prepare',
        jobId: parallel.body.result.jobId,
      });
      if (!parallelPrepared.body.ok) throw new Error(parallelPrepared.body.error);
    } finally {
      await run(
        `UPDATE ScheduledJobRun SET status = 'COMPLETED'
         WHERE type = 'RECONCILIATION' AND entityKey IN (?, ?) AND status != 'COMPLETED'`,
        [String(trusteeAccountId), String(secondAccount.id)],
      );
      await run('DELETE FROM Trusteeship WHERE bankAccountId = ?', [secondAccount.id]);
      await run('DELETE FROM BankAccount WHERE id = ?', [secondAccount.id]);
    }
  });

  it('blocks settler due prepare while a same-minute settlement simulation is incomplete', async () => {
    const scheduledAt = '2036-01-01T06:00:00.000Z';
    const settlementTag = 'ADV-KUL-TLF-7360001-V0';

    await run(
      `INSERT INTO Settlement
       (tag, trusteeAccountId, charityId, amount, balance, count, createdAt, dueBy, updatedAt, status)
       VALUES (?, ?, ?, 5000, 5000, 1, ?, ?, ?, 'SCHEDULED')`,
      [
        settlementTag,
        trusteeAccountId,
        demos.mcgyver.charityId,
        scheduledAt,
        '2036-01-02T00:00:00.000Z',
        scheduledAt,
      ],
    );

    const simulation = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'simulate-trustee-settlement', bankAccountId: trusteeAccountId },
      scheduledAt,
      key: 'outbound-KULMBB-pipeline',
    });
    if (!simulation.body.ok) throw new Error(simulation.body.error);
    const settlerDue = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'settle-overdue-settlements', bankAccountId: trusteeAccountId },
      scheduledAt,
      key: 'settler-KULMBB-pipeline',
    });
    if (!settlerDue.body.ok) throw new Error(settlerDue.body.error);

    await rpc({ action: 'prepare', jobId: simulation.body.result.jobId });
    await rpc({ action: 'execute', jobId: simulation.body.result.jobId });

    const blocked = await rpc({ action: 'prepare', jobId: settlerDue.body.result.jobId }, true);
    expect(blocked.response.status).toBe(500);
    if (blocked.body.ok) throw new Error('Settler due unexpectedly prepared before simulation');
    expect(blocked.body.error).toContain('Settlement simulation job');
    expect(blocked.body.error).toContain(simulation.body.result.jobId);

    await rpc({ action: 'complete', jobId: simulation.body.result.jobId });
    const prepared = await rpc<{
      preliminaryReconciliation: { debits: { matched: Array<[number, string]> } };
    }>({ action: 'prepare', jobId: settlerDue.body.result.jobId });
    if (!prepared.body.ok) throw new Error(prepared.body.error);
    expect(prepared.body.result.preliminaryReconciliation.debits.matched).toEqual(
      expect.arrayContaining([expect.arrayContaining([expect.any(Number), settlementTag])]),
    );
    await run("UPDATE ScheduledJobRun SET status = 'COMPLETED' WHERE id IN (?, ?)", [
      simulation.body.result.jobId,
      settlerDue.body.result.jobId,
    ]);
  });

  it('blocks collector due prepare while a same-minute remittance simulation is incomplete', async () => {
    const scheduledAt = '2036-01-01T08:00:00.000Z';
    const remittanceTag = 'REM-KUL-MCG-7360002-V0';

    await run(
      `INSERT INTO Remittance
       (tag, merchantId, amount, balance, count, closedBy, dueBy, createdAt, updatedAt, issuedAt, status, openReason)
       VALUES (?, ?, 15000, 15000, 1, ?, ?, ?, ?, ?, 'ISSUED', 'SCHEDULED_ROTATION')`,
      [
        remittanceTag,
        demos.mcgyver.merchantId,
        scheduledAt,
        '2036-01-02T00:00:00.000Z',
        scheduledAt,
        scheduledAt,
        scheduledAt,
      ],
    );

    const simulation = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'simulate-merchant-remittance', merchantId: demos.mcgyver.merchantId },
      scheduledAt,
      key: 'inbound-MCG-pipeline',
    });
    if (!simulation.body.ok) throw new Error(simulation.body.error);
    const collectorDue = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'collect-overdue-remittances', merchantId: demos.mcgyver.merchantId },
      scheduledAt,
      key: 'collect-MCG-pipeline',
    });
    if (!collectorDue.body.ok) throw new Error(collectorDue.body.error);

    await rpc({ action: 'prepare', jobId: simulation.body.result.jobId });

    const blocked = await rpc({ action: 'prepare', jobId: collectorDue.body.result.jobId }, true);
    expect(blocked.response.status).toBe(500);
    if (blocked.body.ok) throw new Error('Collector due unexpectedly prepared before simulation');
    expect(blocked.body.error).toContain('Remittance simulation job');
    expect(blocked.body.error).toContain(simulation.body.result.jobId);

    await rpc({ action: 'execute', jobId: simulation.body.result.jobId });
    await rpc({ action: 'complete', jobId: simulation.body.result.jobId });
    const prepared = await rpc<{
      preliminaryReconciliation: { credits: { matched: Array<[number, string]> } };
    }>({ action: 'prepare', jobId: collectorDue.body.result.jobId });
    if (!prepared.body.ok) throw new Error(prepared.body.error);
    expect(prepared.body.result.preliminaryReconciliation.credits.matched).toEqual(
      expect.arrayContaining([expect.arrayContaining([expect.any(Number), remittanceTag])]),
    );
    await run("UPDATE ScheduledJobRun SET status = 'COMPLETED' WHERE id IN (?, ?)", [
      simulation.body.result.jobId,
      collectorDue.body.result.jobId,
    ]);
  });

  it('orders same-minute settlement simulation before settler due for dispatch', async () => {
    const scheduledAt = '2036-01-01T07:00:00.000Z';

    const simulation = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'simulate-trustee-settlement', bankAccountId: trusteeAccountId },
      scheduledAt,
      key: 'outbound-KULMBB-dispatch',
    });
    if (!simulation.body.ok) throw new Error(simulation.body.error);
    const settlerDue = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'settle-overdue-settlements', bankAccountId: trusteeAccountId },
      scheduledAt,
      key: 'settler-KULMBB-dispatch',
    });
    if (!settlerDue.body.ok) throw new Error(settlerDue.body.error);

    const dispatchable = await rpc<Array<{ id: string; type: string }>>({
      action: 'recoverableForDispatch',
    });
    if (!dispatchable.body.ok) throw new Error(dispatchable.body.error);
    const sameMinute = dispatchable.body.result.filter(({ id }) =>
      [simulation.body.result.jobId, settlerDue.body.result.jobId].includes(id),
    );
    expect(sameMinute.map(({ id }) => id)).toEqual([
      simulation.body.result.jobId,
      settlerDue.body.result.jobId,
    ]);
    await run("UPDATE ScheduledJobRun SET status = 'COMPLETED' WHERE id IN (?, ?)", [
      simulation.body.result.jobId,
      settlerDue.body.result.jobId,
    ]);
  });

  it('runs a due job from the Durable Object alarm through its child Workflow', async () => {
    const scheduledAt = new Date(Math.floor(Date.now() / 60_000) * 60_000);
    const inactiveSchedule = `${(scheduledAt.getUTCMinutes() + 1) % 60} * * * *`;
    await run('UPDATE Merchant SET acknowledgementFrequency = ?, remittanceAdviceFrequency = ?', [
      inactiveSchedule,
      inactiveSchedule,
    ]);
    await run('UPDATE RemittanceSimulation SET remittanceFrequency = ?', [inactiveSchedule]);
    await run('UPDATE BankAccount SET reconciliationFrequency = ?, settlementAdviceFrequency = ?', [
      inactiveSchedule,
      inactiveSchedule,
    ]);
    await run('UPDATE SettlementSimulation SET settlementFrequency = ?', [inactiveSchedule]);
    await run("UPDATE RemittanceSimulation SET remittanceFrequency = '* * * * *' WHERE id = ?", [
      demos.chris.merchantId,
    ]);

    const due = await rpc<
      Array<{ type: string; merchantId?: number; jobId: string; scheduledAt: string }>
    >({
      action: 'selectDue',
      scheduledAt: scheduledAt.toISOString(),
    });
    if (!due.body.ok) throw new Error(due.body.error);
    expect(due.body.result).toEqual([
      expect.objectContaining({
        type: 'simulate-merchant-remittance',
        merchantId: demos.chris.merchantId,
        scheduledAt: scheduledAt.toISOString(),
      }),
    ]);
    const [{ jobId }] = due.body.result;

    const alarm = await rpc<{ logicalScheduledAt: string }>({
      action: 'schedulerReschedule',
      referenceTime: scheduledAt.getTime(),
    });
    if (!alarm.body.ok) throw new Error(alarm.body.error);
    expect(alarm.body.result.logicalScheduledAt).toBe(scheduledAt.toISOString());

    const deadline = Date.now() + 10_000;
    let persisted: { status: string; resultKey: string | null } | undefined;
    while (Date.now() < deadline) {
      [persisted] = await sql<{ status: string; resultKey: string | null }>(
        'SELECT status, resultKey FROM ScheduledJobRun WHERE id = ?',
        [jobId],
      );
      if (persisted?.status === 'COMPLETED') break;
      if (persisted?.status === 'FAILED') {
        throw new Error(`Scheduled job ${jobId} failed during alarm dispatch`);
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    expect(persisted).toEqual({ status: 'COMPLETED', resultKey: 'credits:0' });
    const workflow = await rpc<{ status: string; output?: unknown }>({
      action: 'workflowStatus',
      jobId,
    });
    if (!workflow.body.ok) throw new Error(workflow.body.error);
    expect(workflow.body.result).toMatchObject({
      status: 'complete',
      output: { jobId, status: 'COMPLETED' },
    });
  });

  it('marks scheduled jobs FAILED after max failures and unblocks the pipeline', async () => {
    const newerAt = '2037-01-01T05:00:00.000Z';
    const olderAt = '2037-01-01T04:00:00.000Z';

    await run(
      `UPDATE ScheduledJobRun SET status = 'COMPLETED'
       WHERE type = 'RECONCILIATION' AND entityKey = ? AND status != 'COMPLETED'`,
      [String(trusteeAccountId)],
    );

    const stuck = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: trusteeAccountId },
      scheduledAt: olderAt,
      key: 'reconciliation-KULMBB-failed-older',
    });
    if (!stuck.body.ok) throw new Error(stuck.body.error);
    await rpc({ action: 'prepare', jobId: stuck.body.result.jobId });
    await rpc({ action: 'reconciliation', jobId: stuck.body.result.jobId, phase: 'header' });

    const blocked = await rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'reconcile-trustee', bankAccountId: trusteeAccountId },
      scheduledAt: newerAt,
      key: 'reconciliation-KULMBB-failed-newer',
    });
    if (!blocked.body.ok) throw new Error(blocked.body.error);
    const blockedPrepare = await rpc({ action: 'prepare', jobId: blocked.body.result.jobId }, true);
    expect(blockedPrepare.response.status).toBe(500);
    if (blockedPrepare.body.ok) throw new Error('Newer reconciliation unexpectedly prepared');
    expect(blockedPrepare.body.error).toContain('Active reconciliation job');

    const terminal = await rpc<{ status: string; failureCount: number; lastError: string | null }>({
      action: 'recordFailure',
      jobId: stuck.body.result.jobId,
      repeat: 5,
      message: 'verify mismatch',
    });
    if (!terminal.body.ok) throw new Error(terminal.body.error);
    expect(terminal.body.result).toEqual({
      status: 'FAILED',
      failureCount: 5,
      lastError: 'verify mismatch',
    });

    const [failedJob] = await sql<{ status: string; failureCount: number; lastError: string }>(
      'SELECT status, failureCount, lastError FROM ScheduledJobRun WHERE id = ?',
      [stuck.body.result.jobId],
    );
    expect(failedJob).toEqual({
      status: 'FAILED',
      failureCount: 5,
      lastError: 'verify mismatch',
    });

    const unblocked = await rpc({ action: 'prepare', jobId: blocked.body.result.jobId });
    if (!unblocked.body.ok) throw new Error(unblocked.body.error);

    const dispatchable = await rpc<Array<{ id: string; status: string }>>({
      action: 'recoverableForDispatch',
    });
    if (!dispatchable.body.ok) throw new Error(dispatchable.body.error);
    expect(dispatchable.body.result.map(({ id }) => id)).not.toContain(stuck.body.result.jobId);
    expect(dispatchable.body.result.map(({ id }) => id)).toContain(blocked.body.result.jobId);

    await run(`UPDATE ScheduledJobRun SET status = 'COMPLETED' WHERE id IN (?, ?)`, [
      stuck.body.result.jobId,
      blocked.body.result.jobId,
    ]);
  });
});
