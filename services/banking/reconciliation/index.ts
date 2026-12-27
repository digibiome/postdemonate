import {
  BankRecordStatus,
  DonationStatus,
  ReconciliationRunStatus,
  ReconciliationType,
  RemittanceStatus,
  ScheduledJobStatus,
  SettlementStatus,
} from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { prisma } from '@/libraries/prisma';
import {
  creditConfig,
  debitConfig,
  splitFailedEntries,
} from '@/services/banking/reconciliation/config';
import {
  matchEntriesToAdvices,
  prepareBankingContext,
} from '@/services/banking/reconciliation/utilities';
import type {
  Entry,
  MatchingAdvice,
  ReconciliationPlan,
  ScheduledMatchingAdvice,
} from '@/services/banking/types';

function serializeAdvices(advices: Map<string, MatchingAdvice>): ScheduledMatchingAdvice[] {
  return Array.from(advices, ([tag, advice]) => ({
    tag,
    amount: advice.amount,
    balance: advice.balance,
    dueBy: advice.dueBy.toISOString(),
    latestTransactionAt: advice.latestTransactionAt?.toISOString(),
  })).sort((left, right) => left.tag.localeCompare(right.tag));
}

function deserializeAdvices(advices: ScheduledMatchingAdvice[]): Map<string, MatchingAdvice> {
  return new Map(
    advices.map(({ tag, dueBy, latestTransactionAt, ...advice }) => [
      tag,
      {
        ...advice,
        dueBy: new Date(dueBy),
        latestTransactionAt:
          latestTransactionAt === undefined ? undefined : new Date(latestTransactionAt),
      },
    ]),
  );
}

function remittanceTarget(advice: ScheduledMatchingAdvice) {
  const status = advice.balance > 0 ? RemittanceStatus.PARTIAL : RemittanceStatus.RECEIVED;
  return {
    status,
    receivedAt:
      status === RemittanceStatus.RECEIVED && advice.latestTransactionAt !== undefined
        ? new Date(advice.latestTransactionAt)
        : null,
  };
}

function settlementTarget(advice: ScheduledMatchingAdvice) {
  const status = advice.balance > 0 ? SettlementStatus.PARTIAL : SettlementStatus.RELEASED;
  return {
    status,
    releasedAt:
      status === SettlementStatus.RELEASED && advice.latestTransactionAt !== undefined
        ? new Date(advice.latestTransactionAt)
        : null,
  };
}

function sameDate(left: Date | null, right: Date | null) {
  return left?.getTime() === right?.getTime();
}

function assertCount(actual: number, expected: number, subject: string) {
  if (actual !== expected) throw new Error(`${subject}: expected ${expected}, found ${actual}`);
}

function assertPlanAdviceInvariants(plan: ReconciliationPlan) {
  for (const advice of plan.credits.advices) {
    if (advice.balance < 0) {
      throw new Error(`Remittance ${advice.tag} has negative balance ${advice.balance}`);
    }
    if (remittanceTarget(advice).status === RemittanceStatus.RECEIVED && advice.balance !== 0) {
      throw new Error(`Remittance ${advice.tag} is RECEIVED but balance is ${advice.balance}`);
    }
  }
  for (const advice of plan.debits.advices) {
    if (advice.balance < 0) {
      throw new Error(`Settlement ${advice.tag} has negative balance ${advice.balance}`);
    }
    if (settlementTarget(advice).status === SettlementStatus.RELEASED && advice.balance !== 0) {
      throw new Error(`Settlement ${advice.tag} is RELEASED but balance is ${advice.balance}`);
    }
  }
}

function adviceMap(advices: { tag: string; amount: number; balance: number; dueBy: Date }[]) {
  return new Map(
    advices.map(({ tag, ...advice }) => [
      tag,
      { latestTransactionAt: undefined, ...advice } as MatchingAdvice,
    ]),
  );
}

/**
 * Finds the entries that the account balance does not include yet. Money counts from the first
 * reconciliation that sees it, matched or not. An entry with a match attempt is always included,
 * also when a release that did not set `countedAt` made the attempt.
 */
function uncountedEntries(entries: Entry[]) {
  return entries.filter(
    ({ countedAt, matchAttemptCount }) => countedAt === null && matchAttemptCount === 0,
  );
}

function entryTotal(entries: Entry[]) {
  return entries.reduce((sum, entry) => sum + entry.amount, 0);
}

function sortedIds(entries: Entry[]) {
  return entries.map(({ id }) => id).sort((left, right) => left - right);
}

function uniqueSortedAdviceTags(matched: Array<[number, string]>) {
  return [...new Set(matched.map(([, tag]) => tag))].sort((left, right) =>
    left.localeCompare(right),
  );
}

function advicesForTags(advices: ScheduledMatchingAdvice[], tags: string[]) {
  const tagSet = new Set(tags);
  return advices.filter((advice) => tagSet.has(advice.tag));
}

export async function prepareReconciliation(
  tx: TransactionClient,
  bankAccountId: number,
  timestamp = new Date(),
): Promise<ReconciliationPlan> {
  const { bankAccount, reconciliation } = await prepareBankingContext(tx, bankAccountId, timestamp);
  const [
    unreconciledCredits,
    unreconciledRemittances,
    unreconciledDebits,
    unreconciledSettlements,
  ] = await Promise.all([
    creditConfig.getEntries(tx, bankAccount.id),
    creditConfig.getAdvices(tx, bankAccount.id),
    debitConfig.getEntries(tx, bankAccount.id),
    debitConfig.getAdvices(tx, bankAccount.id),
  ]);
  const [matchedCredits, unmatchedCredits, remittances] =
    bankAccount.reconciliationType === ReconciliationType.MANUAL
      ? ([
          new Map<number, string>(),
          new Set<number>(),
          adviceMap(unreconciledRemittances),
        ] as const)
      : matchEntriesToAdvices(unreconciledCredits, unreconciledRemittances, creditConfig.regex);
  const [matchedDebits, unmatchedDebits, settlements] =
    bankAccount.reconciliationType === ReconciliationType.MANUAL
      ? ([
          new Map<number, string>(),
          new Set<number>(),
          adviceMap(unreconciledSettlements),
        ] as const)
      : matchEntriesToAdvices(unreconciledDebits, unreconciledSettlements, debitConfig.regex);
  const creditsById = new Map(unreconciledCredits.map((entry) => [entry.id, entry]));
  const debitsById = new Map(unreconciledDebits.map((entry) => [entry.id, entry]));
  const [terminalUnmatchedCredits, retriedCredits] = splitFailedEntries(
    unmatchedCredits,
    creditsById,
  );
  const [terminalUnmatchedDebits, retriedDebits] = splitFailedEntries(unmatchedDebits, debitsById);
  const countedCredits = uncountedEntries(unreconciledCredits);
  const countedDebits = uncountedEntries(unreconciledDebits);
  const creditAdvices = serializeAdvices(remittances);
  const debitAdvices = serializeAdvices(settlements);
  const touchedCreditAdviceTags = uniqueSortedAdviceTags(Array.from(matchedCredits));
  const touchedDebitAdviceTags = uniqueSortedAdviceTags(Array.from(matchedDebits));
  const touchedCreditTagSet = new Set(touchedCreditAdviceTags);
  const touchedDebitTagSet = new Set(touchedDebitAdviceTags);
  const remittanceDonationTags = creditAdvices
    .filter(
      (advice) =>
        touchedCreditTagSet.has(advice.tag) &&
        remittanceTarget(advice).status === RemittanceStatus.RECEIVED,
    )
    .map(({ tag }) => tag);
  const settlementDonationTags = debitAdvices
    .filter(
      (advice) =>
        touchedDebitTagSet.has(advice.tag) &&
        settlementTarget(advice).status === SettlementStatus.RELEASED,
    )
    .map(({ tag }) => tag);
  const [remittanceDonations, settlementDonations] = await Promise.all([
    tx.donation.findMany({
      where: { acknowledgement: { remittanceTag: { in: remittanceDonationTags } } },
      orderBy: { id: 'asc' },
      select: { id: true },
    }),
    tx.donation.findMany({
      where: { settlementTag: { in: settlementDonationTags } },
      orderBy: { id: 'asc' },
      select: { id: true },
    }),
  ]);

  const plan = {
    bankAccount: {
      id: bankAccount.id,
      openingBalance: bankAccount.balance,
      closingBalance: bankAccount.balance +
        entryTotal(countedCredits) -
        entryTotal(countedDebits),
    },
    reconciliation: {
      tag: reconciliation.tag,
      timestamp: reconciliation.timestamp.toISOString(),
    },
    credits: {
      matched: Array.from(matchedCredits).sort(([left], [right]) => left - right),
      unmatched: Array.from(unmatchedCredits).sort((left, right) => left - right),
      terminalUnmatched: Array.from(terminalUnmatchedCredits).sort((left, right) => left - right),
      retried: retriedCredits.sort(([left], [right]) => left - right),
      counted: sortedIds(countedCredits),
      advices: creditAdvices,
      touchedAdviceTags: touchedCreditAdviceTags,
      donationIds: remittanceDonations.map(({ id }) => id),
    },
    debits: {
      matched: Array.from(matchedDebits).sort(([left], [right]) => left - right),
      unmatched: Array.from(unmatchedDebits).sort((left, right) => left - right),
      terminalUnmatched: Array.from(terminalUnmatchedDebits).sort((left, right) => left - right),
      retried: retriedDebits.sort(([left], [right]) => left - right),
      counted: sortedIds(countedDebits),
      advices: debitAdvices,
      touchedAdviceTags: touchedDebitAdviceTags,
      donationIds: settlementDonations.map(({ id }) => id),
    },
  };
  assertPlanAdviceInvariants(plan);
  return plan;
}

export async function verifyReconciliationHeader(tx: TransactionClient, plan: ReconciliationPlan) {
  const reconciliation = await tx.reconciliation.findUnique({
    where: { tag: plan.reconciliation.tag },
  });
  const reconciledRecords = plan.credits.matched.length + plan.debits.matched.length;
  const unreconciledRecords = plan.credits.unmatched.length + plan.debits.unmatched.length;
  if (
    reconciliation === null ||
    reconciliation.bankAccountId !== plan.bankAccount.id ||
    reconciliation.reconciledRecords !== reconciledRecords ||
    reconciliation.unreconciledRecords !== unreconciledRecords ||
    reconciliation.openingBalance !== plan.bankAccount.openingBalance ||
    reconciliation.closingBalance !== plan.bankAccount.closingBalance ||
    reconciliation.createdAt.toISOString() !== plan.reconciliation.timestamp
  ) {
    throw new Error(`Reconciliation header ${plan.reconciliation.tag} does not match its plan`);
  }
}

export async function recordReconciliation(
  tx: TransactionClient,
  plan: ReconciliationPlan,
  jobId?: string,
  planJson?: string,
) {
  const timestamp = new Date(plan.reconciliation.timestamp);
  const reconciledRecords = plan.credits.matched.length + plan.debits.matched.length;
  const unreconciledRecords = plan.credits.unmatched.length + plan.debits.unmatched.length;

  await tx.reconciliation.upsert({
    where: { tag: plan.reconciliation.tag },
    create: {
      tag: plan.reconciliation.tag,
      bankAccountId: plan.bankAccount.id,
      reconciledRecords,
      unreconciledRecords,
      openingBalance: plan.bankAccount.openingBalance,
      closingBalance: plan.bankAccount.closingBalance,
      createdAt: timestamp,
    },
    update: {},
  });
  await verifyReconciliationHeader(tx, plan);
  if (jobId === undefined || planJson === undefined) return;

  const run = await tx.reconciliationRun.upsert({
    where: { jobId },
    create: {
      jobId,
      reconciliationTag: plan.reconciliation.tag,
      planJson,
      expectedMatchedCredits: plan.credits.matched.length,
      expectedUnmatchedCredits: plan.credits.unmatched.length,
      expectedMatchedDebits: plan.debits.matched.length,
      expectedUnmatchedDebits: plan.debits.unmatched.length,
    },
    update: {},
  });
  if (
    run.reconciliationTag !== plan.reconciliation.tag ||
    run.planJson !== planJson ||
    run.expectedMatchedCredits !== plan.credits.matched.length ||
    run.expectedUnmatchedCredits !== plan.credits.unmatched.length ||
    run.expectedMatchedDebits !== plan.debits.matched.length ||
    run.expectedUnmatchedDebits !== plan.debits.unmatched.length
  ) {
    throw new Error(`Reconciliation run ${jobId} does not match its immutable plan`);
  }
  await tx.scheduledJobRun.updateMany({
    where: { id: jobId, status: ScheduledJobStatus.PREPARED },
    data: { status: ScheduledJobStatus.RUNNING, startedAt: timestamp },
  });
  await tx.scheduledJobRun.updateMany({
    where: { id: jobId, resultKey: null },
    data: { resultKey: plan.reconciliation.tag },
  });
  const scheduledJob = await tx.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
  if (scheduledJob.resultKey !== plan.reconciliation.tag) {
    throw new Error(`Reconciliation job ${jobId} result key changed`);
  }
}

export async function verifyReconciledCredits(tx: TransactionClient, plan: ReconciliationPlan) {
  const tag = plan.reconciliation.tag;
  const links = await tx.creditReconciliation.findMany({
    where: { reconciliationTag: tag },
    orderBy: { creditId: 'asc' },
  });
  assertCount(links.length, plan.credits.matched.length, 'credit reconciliation links');
  const expectedLinks = new Map(plan.credits.matched);
  for (const link of links) {
    if (expectedLinks.get(link.creditId) !== link.remittanceTag) {
      throw new Error(`Credit reconciliation link ${link.creditId} does not match its plan`);
    }
  }
  const matched = await tx.credit.count({
    where: {
      id: { in: plan.credits.matched.map(([id]) => id) },
      status: BankRecordStatus.RECONCILED,
    },
  });
  assertCount(matched, plan.credits.matched.length, 'reconciled credits');
  const terminalUnmatched = await tx.credit.count({
    where: { id: { in: plan.credits.terminalUnmatched }, status: BankRecordStatus.UNMATCHED },
  });
  assertCount(terminalUnmatched, plan.credits.terminalUnmatched.length, 'unmatched credits');
  const countedIds = plan.credits.counted ?? [];
  assertCount(
    await tx.credit.count({ where: { id: { in: countedIds }, countedAt: { not: null } } }),
    countedIds.length,
    'counted credits',
  );
  for (const [id, matchAttemptCount] of plan.credits.retried) {
    const credit = await tx.credit.findUnique({ where: { id } });
    if (
      credit === null ||
      credit.status !== BankRecordStatus.UNRECONCILED ||
      credit.matchAttemptCount !== matchAttemptCount
    ) {
      throw new Error(`Retried credit ${id} does not match its plan`);
    }
  }
}

export async function recordReconciledCredits(
  tx: TransactionClient,
  plan: ReconciliationPlan,
  jobId?: string,
) {
  if (jobId !== undefined) {
    await tx.reconciliationRun.updateMany({
      where: { jobId, status: ReconciliationRunStatus.PREPARED },
      data: { status: ReconciliationRunStatus.RECORDING_CREDITS },
    });
  }
  await creditConfig.saveReconciledEntries(
    new Map(plan.credits.matched),
    new Set(plan.credits.terminalUnmatched),
    plan.credits.retried,
    plan.credits.counted ?? [],
    { tag: plan.reconciliation.tag, timestamp: new Date(plan.reconciliation.timestamp) },
    tx,
  );
  await verifyReconciledCredits(tx, plan);
  if (jobId !== undefined) {
    await tx.reconciliationRun.updateMany({
      where: { jobId, status: ReconciliationRunStatus.RECORDING_CREDITS },
      data: { status: ReconciliationRunStatus.RECORDING_DEBITS },
    });
  }
}

export async function verifyReconciledDebits(tx: TransactionClient, plan: ReconciliationPlan) {
  const tag = plan.reconciliation.tag;
  const links = await tx.debitReconciliation.findMany({
    where: { reconciliationTag: tag },
    orderBy: { debitId: 'asc' },
  });
  assertCount(links.length, plan.debits.matched.length, 'debit reconciliation links');
  const expectedLinks = new Map(plan.debits.matched);
  for (const link of links) {
    if (expectedLinks.get(link.debitId) !== link.settlementTag) {
      throw new Error(`Debit reconciliation link ${link.debitId} does not match its plan`);
    }
  }
  const matched = await tx.debit.count({
    where: {
      id: { in: plan.debits.matched.map(([id]) => id) },
      status: BankRecordStatus.RECONCILED,
    },
  });
  const terminalUnmatched = await tx.debit.count({
    where: { id: { in: plan.debits.terminalUnmatched }, status: BankRecordStatus.UNMATCHED },
  });
  assertCount(matched, plan.debits.matched.length, 'reconciled debits');
  assertCount(terminalUnmatched, plan.debits.terminalUnmatched.length, 'unmatched debits');
  const countedIds = plan.debits.counted ?? [];
  assertCount(
    await tx.debit.count({ where: { id: { in: countedIds }, countedAt: { not: null } } }),
    countedIds.length,
    'counted debits',
  );
  for (const [id, matchAttemptCount] of plan.debits.retried) {
    const debit = await tx.debit.findUnique({ where: { id } });
    if (
      debit === null ||
      debit.status !== BankRecordStatus.UNRECONCILED ||
      debit.matchAttemptCount !== matchAttemptCount
    ) {
      throw new Error(`Retried debit ${id} does not match its plan`);
    }
  }
}

export async function recordReconciledDebits(
  tx: TransactionClient,
  plan: ReconciliationPlan,
  jobId?: string,
) {
  await debitConfig.saveReconciledEntries(
    new Map(plan.debits.matched),
    new Set(plan.debits.terminalUnmatched),
    plan.debits.retried,
    plan.debits.counted ?? [],
    { tag: plan.reconciliation.tag, timestamp: new Date(plan.reconciliation.timestamp) },
    tx,
  );
  await verifyReconciledDebits(tx, plan);
  if (jobId !== undefined) {
    await tx.reconciliationRun.updateMany({
      where: { jobId, status: ReconciliationRunStatus.RECORDING_DEBITS },
      data: { status: ReconciliationRunStatus.UPDATING_ADVICES },
    });
  }
}

export async function verifyReconciledAdvices(tx: TransactionClient, plan: ReconciliationPlan) {
  const timestamp = new Date(plan.reconciliation.timestamp);
  const tag = plan.reconciliation.tag;
  assertPlanAdviceInvariants(plan);
  const touchedCreditAdvices = advicesForTags(plan.credits.advices, plan.credits.touchedAdviceTags);
  const touchedDebitAdvices = advicesForTags(plan.debits.advices, plan.debits.touchedAdviceTags);
  for (const advice of touchedCreditAdvices) {
    const expected = remittanceTarget(advice);
    const actual = await tx.remittance.findUnique({ where: { tag: advice.tag } });
    if (
      actual === null ||
      actual.balance !== advice.balance ||
      actual.status !== expected.status ||
      actual.lastReconciliationTag !== tag ||
      !sameDate(actual.receivedAt, expected.receivedAt)
    ) {
      throw new Error(`Remittance ${advice.tag} does not match reconciliation ${tag}`);
    }
  }
  for (const advice of touchedDebitAdvices) {
    const expected = settlementTarget(advice);
    const actual = await tx.settlement.findUnique({ where: { tag: advice.tag } });
    if (
      actual === null ||
      actual.balance !== advice.balance ||
      actual.status !== expected.status ||
      actual.lastReconciliationTag !== tag ||
      !sameDate(actual.releasedAt, expected.releasedAt)
    ) {
      throw new Error(`Settlement ${advice.tag} does not match reconciliation ${tag}`);
    }
  }
  const [markedRemittances, markedSettlements] = await Promise.all([
    tx.remittance.count({ where: { lastReconciliationTag: tag } }),
    tx.settlement.count({ where: { lastReconciliationTag: tag } }),
  ]);
  assertCount(markedRemittances, plan.credits.touchedAdviceTags.length, 'marked remittances');
  assertCount(markedSettlements, plan.debits.touchedAdviceTags.length, 'marked settlements');
  const creditDonations = await tx.donation.findMany({
    where: { id: { in: plan.credits.donationIds } },
    include: { acknowledgement: { select: { remittanceTag: true } } },
  });
  assertCount(creditDonations.length, plan.credits.donationIds.length, 'credit-side donations');
  const creditAdviceByTag = new Map(touchedCreditAdvices.map((advice) => [advice.tag, advice]));
  for (const donation of creditDonations) {
    const advice = creditAdviceByTag.get(donation.acknowledgement.remittanceTag);
    if (advice === undefined) throw new Error(`Donation ${donation.id} has no planned remittance`);
    const expected = remittanceTarget(advice);
    if (
      donation.status !== DonationStatus.REMITTED ||
      donation.lastReconciliationTag !== tag ||
      !sameDate(donation.remittedAt, expected.receivedAt)
    ) {
      throw new Error(`Donation ${donation.id} does not match remittance reconciliation ${tag}`);
    }
  }
  const debitDonations = await tx.donation.findMany({
    where: { id: { in: plan.debits.donationIds } },
  });
  assertCount(debitDonations.length, plan.debits.donationIds.length, 'debit-side donations');
  const debitAdviceByTag = new Map(touchedDebitAdvices.map((advice) => [advice.tag, advice]));
  for (const donation of debitDonations) {
    if (donation.settlementTag === null)
      throw new Error(`Donation ${donation.id} has no settlement`);
    const advice = debitAdviceByTag.get(donation.settlementTag);
    if (advice === undefined) throw new Error(`Donation ${donation.id} has no planned settlement`);
    const expected = settlementTarget(advice);
    if (
      donation.status !== DonationStatus.RELEASED ||
      donation.lastReconciliationTag !== tag ||
      !sameDate(donation.releasedAt, expected.releasedAt)
    ) {
      throw new Error(`Donation ${donation.id} does not match settlement reconciliation ${tag}`);
    }
  }
  const markedDonationIds = (
    await tx.donation.findMany({
      where: { lastReconciliationTag: tag },
      orderBy: { id: 'asc' },
      select: { id: true },
    })
  ).map(({ id }) => id);
  const expectedDonationIds = Array.from(
    new Set([...plan.credits.donationIds, ...plan.debits.donationIds]),
  ).sort((left, right) => left - right);
  if (JSON.stringify(markedDonationIds) !== JSON.stringify(expectedDonationIds)) {
    throw new Error(`Donation markers do not exactly match reconciliation ${tag}`);
  }
  const account = await tx.bankAccount.findUniqueOrThrow({ where: { id: plan.bankAccount.id } });
  if (
    account.balance !== plan.bankAccount.closingBalance ||
    account.lastReconciliationTag !== tag ||
    !sameDate(account.lastReconciliationAt, timestamp)
  ) {
    throw new Error(`Bank account ${plan.bankAccount.id} does not match reconciliation ${tag}`);
  }
  assertCount(
    await tx.bankAccount.count({ where: { lastReconciliationTag: tag } }),
    1,
    'marked bank accounts',
  );
}

export async function updateReconciledAdvices(
  tx: TransactionClient,
  plan: ReconciliationPlan,
  jobId?: string,
) {
  const timestamp = new Date(plan.reconciliation.timestamp);
  const tag = plan.reconciliation.tag;
  await creditConfig.updateAdvicesAndDonations(
    deserializeAdvices(advicesForTags(plan.credits.advices, plan.credits.touchedAdviceTags)),
    plan.credits.donationIds,
    timestamp,
    tag,
    tx,
  );
  await debitConfig.updateAdvicesAndDonations(
    deserializeAdvices(advicesForTags(plan.debits.advices, plan.debits.touchedAdviceTags)),
    plan.debits.donationIds,
    timestamp,
    tag,
    tx,
  );
  await tx.bankAccount.updateMany({
    where: {
      id: plan.bankAccount.id,
      OR: [{ lastReconciliationAt: null }, { lastReconciliationAt: { lte: timestamp } }],
    },
    data: {
      balance: plan.bankAccount.closingBalance,
      lastReconciliationTag: tag,
      lastReconciliationAt: timestamp,
    },
  });
  await verifyReconciledAdvices(tx, plan);
  if (jobId !== undefined) {
    await tx.reconciliationRun.updateMany({
      where: { jobId, status: ReconciliationRunStatus.UPDATING_ADVICES },
      data: { status: ReconciliationRunStatus.VERIFYING },
    });
  }
}

export async function verifyReconciliationResult(
  tx: TransactionClient,
  plan: ReconciliationPlan,
  jobId?: string,
) {
  await verifyReconciliationHeader(tx, plan);
  await verifyReconciledCredits(tx, plan);
  await verifyReconciledDebits(tx, plan);
  await verifyReconciledAdvices(tx, plan);
  if (jobId !== undefined) {
    const run = await tx.reconciliationRun.findUnique({ where: { jobId } });
    if (
      run === null ||
      run.reconciliationTag !== plan.reconciliation.tag ||
      run.expectedMatchedCredits !== plan.credits.matched.length ||
      run.expectedUnmatchedCredits !== plan.credits.unmatched.length ||
      run.expectedMatchedDebits !== plan.debits.matched.length ||
      run.expectedUnmatchedDebits !== plan.debits.unmatched.length
    ) {
      throw new Error(`Reconciliation run ${jobId} is incomplete`);
    }
    const job = await tx.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
    console.dir({
      message: 'reconciliation result verified',
      jobId,
      type: job.type,
      phase: run.status,
      failureCount: job.failureCount,
      expectedCounts: {
        matchedCredits: plan.credits.matched.length,
        unmatchedCredits: plan.credits.unmatched.length,
        matchedDebits: plan.debits.matched.length,
        unmatchedDebits: plan.debits.unmatched.length,
      },
      actualCounts: {
        matchedCredits: plan.credits.matched.length,
        unmatchedCredits: plan.credits.unmatched.length,
        matchedDebits: plan.debits.matched.length,
        unmatchedDebits: plan.debits.unmatched.length,
      },
      verificationErrors: [],
    });
  }
}

export async function completeReconciliationJob(
  tx: TransactionClient,
  plan: ReconciliationPlan,
  jobId: string,
) {
  await verifyReconciliationResult(tx, plan, jobId);
  const completedAt = new Date();
  await tx.reconciliationRun.updateMany({
    where: { jobId, status: ReconciliationRunStatus.VERIFYING },
    data: {
      status: ReconciliationRunStatus.COMPLETED,
      verifiedAt: completedAt,
      completedAt,
    },
  });
  const run = await tx.reconciliationRun.findUniqueOrThrow({ where: { jobId } });
  if (run.status !== ReconciliationRunStatus.COMPLETED) {
    throw new Error(`Reconciliation run ${jobId} did not persist completion`);
  }
  await verifyReconciliationResult(tx, plan, jobId);
  await tx.scheduledJobRun.updateMany({
    where: { id: jobId, status: ScheduledJobStatus.RUNNING },
    data: { status: ScheduledJobStatus.VERIFYING, verifiedAt: completedAt },
  });
  await verifyReconciliationResult(tx, plan, jobId);
  await tx.scheduledJobRun.updateMany({
    where: { id: jobId, status: ScheduledJobStatus.VERIFYING },
    data: {
      status: ScheduledJobStatus.COMPLETED,
      completedAt,
      lastError: null,
    },
  });
  const job = await tx.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
  if (job.status !== ScheduledJobStatus.COMPLETED) {
    throw new Error(`Scheduled reconciliation job ${jobId} did not persist completion`);
  }
  await verifyReconciliationResult(tx, plan, jobId);
}

export async function reconcile(
  tx: TransactionClient = prisma,
  bankAccountId: number,
  timestamp = new Date(),
) {
  const plan = await prepareReconciliation(tx, bankAccountId, timestamp);
  await recordReconciliation(tx, plan);
  await recordReconciledCredits(tx, plan);
  await recordReconciledDebits(tx, plan);
  await updateReconciledAdvices(tx, plan);
  await verifyReconciliationResult(tx, plan);
}
