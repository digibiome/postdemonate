import { BankRecordStatus, ReconciliationType } from '@/database/resources/enums';
import { formatTimestamp } from '@/domain/tags';
import { verifyBankAccountForReconciliation } from '@/services/banking/verification';
import type { Database } from '@/libraries/prisma';
import type {
  ReconciliationPlan,
  ReconciliationSidePlan,
  ScheduledMatchingAdvice,
} from '@/services/banking/plan';
import {
  MAX_MATCH_ATTEMPTS,
  matchEntriesToAdvices,
  splitFailedEntries,
  untouchedAdvices,
} from '@/services/banking/reconciliation/utilities';
import { incoming, outgoing, type BankingSide } from '@/services/banking/sides';
import type { Entry, MatchingAdvice } from '@/services/banking/types';

function sameDate(left: Date | null, right: Date | null) {
  return left?.getTime() === right?.getTime();
}

function assertCount(actual: number, expected: number, subject: string) {
  if (actual !== expected) throw new Error(`${subject}: expected ${expected}, found ${actual}`);
}

function ascending(ids: Iterable<number>) {
  return Array.from(ids).sort((left, right) => left - right);
}

function serializeAdvices(advices: Map<string, MatchingAdvice>): ScheduledMatchingAdvice[] {
  return Array.from(advices, ([tag, advice]) => ({
    tag,
    amount: advice.amount,
    balance: advice.balance,
    dueBy: advice.dueBy.toISOString(),
    latestTransactionAt: advice.latestTransactionAt?.toISOString(),
  })).sort((left, right) => left.tag.localeCompare(right.tag));
}

/** What the advice has to look like once the plan is carried out. */
function plannedAdvice(
  side: BankingSide,
  { balance, latestTransactionAt }: ScheduledMatchingAdvice,
) {
  const isPaid = balance <= 0;
  return {
    balance,
    status: isPaid ? side.adviceStatus.paid : side.adviceStatus.partial,
    paidAt: isPaid && latestTransactionAt !== undefined ? new Date(latestTransactionAt) : null,
  };
}

/** The advices that a payment of this plan changes. */
function touchedAdvices({ advices, touchedAdviceTags }: ReconciliationSidePlan) {
  const tags = new Set(touchedAdviceTags);
  return advices.filter(({ tag }) => tags.has(tag));
}

function assertNoNegativeBalance(side: BankingSide, { advices }: ReconciliationSidePlan) {
  for (const { tag, balance } of advices) {
    if (balance < 0) throw new Error(`${side.advice} ${tag} has negative balance ${balance}`);
  }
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

async function prepareSide(
  client: Database,
  side: BankingSide,
  bankAccount: { id: number; reconciliationType: ReconciliationType },
): Promise<{ plan: ReconciliationSidePlan; countedTotal: number }> {
  const [entries, unpaid] = await Promise.all([
    side.unreconciledEntries(client, bankAccount.id),
    side.unpaidAdvices(client, bankAccount.id),
  ]);
  const [matched, unmatched, advices] =
    bankAccount.reconciliationType === ReconciliationType.MANUAL
      ? [new Map<number, string>(), new Set<number>(), untouchedAdvices(unpaid)]
      : matchEntriesToAdvices(entries, unpaid, side.tagPattern);
  const [terminalUnmatched, retried] = splitFailedEntries(
    unmatched,
    new Map(entries.map((entry) => [entry.id, entry])),
  );
  const counted = uncountedEntries(entries);
  const plan: ReconciliationSidePlan = {
    matched: Array.from(matched).sort(([left], [right]) => left - right),
    unmatched: ascending(unmatched),
    terminalUnmatched: ascending(terminalUnmatched),
    retried: retried.sort(([left], [right]) => left - right),
    counted: ascending(counted.map(({ id }) => id)),
    advices: serializeAdvices(advices),
    touchedAdviceTags: [...new Set(matched.values())].sort((left, right) =>
      left.localeCompare(right),
    ),
    donationIds: [],
  };
  assertNoNegativeBalance(side, plan);
  const paidTags = touchedAdvices(plan).flatMap(({ tag, balance }) => (balance <= 0 ? [tag] : []));
  plan.donationIds = await side.donationIds(client, paidTags);
  return { plan, countedTotal: entryTotal(counted) };
}

export async function prepareReconciliation(
  client: Database,
  bankAccountId: number,
  timestamp = new Date(),
): Promise<ReconciliationPlan> {
  const { tags, account } = await verifyBankAccountForReconciliation(client, bankAccountId);
  const [credits, debits] = await Promise.all([
    prepareSide(client, incoming, account),
    prepareSide(client, outgoing, account),
  ]);
  return {
    bankAccount: {
      id: account.id,
      openingBalance: account.balance,
      closingBalance: account.balance + credits.countedTotal - debits.countedTotal,
    },
    reconciliation: {
      // The time makes the tag unique per run.
      tag: `REC-${tags.service}-${tags.account}-${formatTimestamp(timestamp)}-V0`,
      timestamp: timestamp.toISOString(),
    },
    credits: credits.plan,
    debits: debits.plan,
  };
}

function plannedHeader({ bankAccount, reconciliation, credits, debits }: ReconciliationPlan) {
  return {
    bankAccountId: bankAccount.id,
    reconciledRecords: credits.matched.length + debits.matched.length,
    unreconciledRecords: credits.unmatched.length + debits.unmatched.length,
    openingBalance: bankAccount.openingBalance,
    closingBalance: bankAccount.closingBalance,
    createdAt: new Date(reconciliation.timestamp),
  };
}

async function verifyReconciliationHeader(client: Database, plan: ReconciliationPlan) {
  const { tag } = plan.reconciliation;
  const planned = plannedHeader(plan);
  const header = await client.reconciliation.findUnique({ where: { tag } });
  if (
    header === null ||
    header.bankAccountId !== planned.bankAccountId ||
    header.reconciledRecords !== planned.reconciledRecords ||
    header.unreconciledRecords !== planned.unreconciledRecords ||
    header.openingBalance !== planned.openingBalance ||
    header.closingBalance !== planned.closingBalance ||
    !sameDate(header.createdAt, planned.createdAt)
  ) {
    throw new Error(`Reconciliation header ${tag} does not match its plan`);
  }
}

export async function recordReconciliationHeader(client: Database, plan: ReconciliationPlan) {
  const { tag } = plan.reconciliation;
  await client.reconciliation.upsert({
    where: { tag },
    create: { tag, ...plannedHeader(plan) },
    update: {},
  });
  await verifyReconciliationHeader(client, plan);
}

/** Checks the payments of one direction, and returns how many were found as planned. */
async function verifySidePayments(
  client: Database,
  side: BankingSide,
  plan: ReconciliationSidePlan,
  reconciliationTag: string,
) {
  const entries = side.entries(client);
  const links = await side.links(client, reconciliationTag);
  assertCount(links.length, plan.matched.length, `${side.payment} reconciliation links`);
  const plannedLinks = new Map(plan.matched);
  for (const { entryId, adviceTag } of links) {
    if (plannedLinks.get(entryId) !== adviceTag) {
      throw new Error(`Reconciliation link of ${side.payment} ${entryId} does not match its plan`);
    }
  }
  const matched = await entries.count({
    where: { id: { in: [...plannedLinks.keys()] }, status: BankRecordStatus.RECONCILED },
  });
  assertCount(matched, plan.matched.length, `reconciled ${side.payment}s`);
  const terminalUnmatched = await entries.count({
    where: { id: { in: plan.terminalUnmatched }, status: BankRecordStatus.UNMATCHED },
  });
  assertCount(terminalUnmatched, plan.terminalUnmatched.length, `unmatched ${side.payment}s`);
  const countedIds = plan.counted ?? [];
  assertCount(
    await entries.count({ where: { id: { in: countedIds }, countedAt: { not: null } } }),
    countedIds.length,
    `counted ${side.payment}s`,
  );
  let retried = 0;
  for (const [id, matchAttemptCount] of plan.retried) {
    const found = await entries.count({
      where: { id, status: BankRecordStatus.UNRECONCILED, matchAttemptCount },
    });
    if (found !== 1) throw new Error(`Retried ${side.payment} ${id} does not match its plan`);
    retried += found;
  }
  return { matched, unmatched: terminalUnmatched + retried };
}

/** Records which payments of one direction were matched, and which were not. */
export async function recordSidePayments(
  client: Database,
  side: BankingSide,
  plan: ReconciliationSidePlan,
  reconciliation: ReconciliationPlan['reconciliation'],
) {
  const entries = side.entries(client);
  const updatedAt = new Date(reconciliation.timestamp);
  await entries.updateMany({
    where: { id: { in: plan.counted ?? [] } },
    data: { countedAt: updatedAt },
  });
  for (const [entryId, adviceTag] of plan.matched) {
    await side.saveLink(client, { entryId, adviceTag, reconciliationTag: reconciliation.tag });
  }
  await entries.updateMany({
    where: { id: { in: plan.matched.map(([id]) => id) } },
    data: { status: BankRecordStatus.RECONCILED, matchAttemptCount: 0, updatedAt },
  });
  await entries.updateMany({
    where: { id: { in: plan.terminalUnmatched } },
    data: {
      status: BankRecordStatus.UNMATCHED,
      matchAttemptCount: MAX_MATCH_ATTEMPTS,
      updatedAt,
    },
  });
  for (const [id, matchAttemptCount] of plan.retried) {
    await entries.updateMany({ where: { id }, data: { matchAttemptCount, updatedAt } });
  }
  await verifySidePayments(client, side, plan, reconciliation.tag);
}

/** Checks what is owed in one direction, and the donations it pays for. */
async function verifySideAdvices(
  client: Database,
  side: BankingSide,
  plan: ReconciliationSidePlan,
  reconciliationTag: string,
) {
  assertNoNegativeBalance(side, plan);
  const planned = new Map(
    touchedAdvices(plan).map((advice) => [advice.tag, plannedAdvice(side, advice)]),
  );
  for (const [tag, expected] of planned) {
    const actual = await side.findAdvice(client, tag);
    if (
      actual === null ||
      actual.balance !== expected.balance ||
      actual.status !== expected.status ||
      actual.lastReconciliationTag !== reconciliationTag ||
      !sameDate(actual.paidAt, expected.paidAt)
    ) {
      throw new Error(`${side.advice} ${tag} does not match reconciliation ${reconciliationTag}`);
    }
  }
  assertCount(
    await side.countReconciledAdvices(client, reconciliationTag),
    plan.touchedAdviceTags.length,
    `marked ${side.advice.toLowerCase()}s`,
  );
  const donations = await side.findDonations(client, plan.donationIds);
  assertCount(donations.length, plan.donationIds.length, `${side.payment}-side donations`);
  for (const { id, adviceTag, status, lastReconciliationTag, paidAt } of donations) {
    const expected = adviceTag === null ? undefined : planned.get(adviceTag);
    if (expected === undefined) {
      throw new Error(`Donation ${id} has no planned ${side.advice.toLowerCase()}`);
    }
    if (
      status !== side.paidDonationStatus ||
      lastReconciliationTag !== reconciliationTag ||
      !sameDate(paidAt, expected.paidAt)
    ) {
      throw new Error(
        `Donation ${id} does not match ${side.advice.toLowerCase()} reconciliation ${reconciliationTag}`,
      );
    }
  }
}

async function verifyReconciledAdvices(client: Database, plan: ReconciliationPlan) {
  const { tag, timestamp } = plan.reconciliation;
  await verifySideAdvices(client, incoming, plan.credits, tag);
  await verifySideAdvices(client, outgoing, plan.debits, tag);
  const markedDonations = await client.donation.findMany({
    where: { lastReconciliationTag: tag },
    select: { id: true },
  });
  const markedDonationIds = ascending(markedDonations.map(({ id }) => id));
  const plannedDonationIds = ascending(
    new Set([...plan.credits.donationIds, ...plan.debits.donationIds]),
  );
  if (JSON.stringify(markedDonationIds) !== JSON.stringify(plannedDonationIds)) {
    throw new Error(`Donation markers do not exactly match reconciliation ${tag}`);
  }
  const account = await client.bankAccount.findUniqueOrThrow({
    where: { id: plan.bankAccount.id },
  });
  if (
    account.balance !== plan.bankAccount.closingBalance ||
    account.lastReconciliationTag !== tag ||
    !sameDate(account.lastReconciliationAt, new Date(timestamp))
  ) {
    throw new Error(`Bank account ${plan.bankAccount.id} does not match reconciliation ${tag}`);
  }
  assertCount(
    await client.bankAccount.count({ where: { lastReconciliationTag: tag } }),
    1,
    'marked bank accounts',
  );
}

/** Updates what is owed in both directions, the donations it pays for, and the balance. */
export async function updateReconciledAdvices(client: Database, plan: ReconciliationPlan) {
  const { tag } = plan.reconciliation;
  const timestamp = new Date(plan.reconciliation.timestamp);
  for (const [side, sidePlan] of [
    [incoming, plan.credits],
    [outgoing, plan.debits],
  ] as const) {
    for (const advice of touchedAdvices(sidePlan)) {
      const { balance, paidAt } = plannedAdvice(side, advice);
      await side.savePaidAdvice(client, advice.tag, {
        balance,
        paidAt,
        reconciliationTag: tag,
        donationIds: sidePlan.donationIds,
      });
    }
  }
  await client.bankAccount.updateMany({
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
  await verifyReconciledAdvices(client, plan);
}

/** Checks everything the plan had to change, and returns how many payments were found. */
export async function verifyReconciliationResult(client: Database, plan: ReconciliationPlan) {
  const { tag } = plan.reconciliation;
  await verifyReconciliationHeader(client, plan);
  const credits = await verifySidePayments(client, incoming, plan.credits, tag);
  const debits = await verifySidePayments(client, outgoing, plan.debits, tag);
  await verifyReconciledAdvices(client, plan);
  return {
    matchedCredits: credits.matched,
    unmatchedCredits: credits.unmatched,
    matchedDebits: debits.matched,
    unmatchedDebits: debits.unmatched,
  };
}
