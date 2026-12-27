import {
  BankRecordStatus,
  DonationStatus,
  RemittanceStatus,
  SettlementStatus,
} from '@/database/resources/enums';
import { remittancesForTrusteeBankAccount } from '@/domain/verification/banking';
import type { Entry, ReconciliationConfig } from '@/services/banking/types';

/**
 * Scheduled reconciliation only loads UNRECONCILED bank records (see getEntries).
 *
 * UNMATCHED records are excluded: ops resolves them manually, and re-running
 * auto-match on the next scheduled reconciliation would produce the same result.
 * Failed auto-match retries up to MAX_MATCH_ATTEMPTS while still UNRECONCILED;
 * the final failure transitions the record to UNMATCHED for the manual queue.
 */
/** Failed auto-match attempts before a bank record is marked UNMATCHED for manual resolution. */
export const MAX_MATCH_ATTEMPTS = 5;

export function splitFailedEntries(
  failedEntryIds: Iterable<number>,
  entriesById: Map<number, Pick<Entry, 'matchAttemptCount'>>,
): [Set<number>, Array<[number, number]>] {
  const terminalUnmatched = new Set<number>();
  const retried: Array<[number, number]> = [];
  for (const id of failedEntryIds) {
    const attempts = entriesById.get(id)?.matchAttemptCount ?? 0;
    if (attempts + 1 >= MAX_MATCH_ATTEMPTS) {
      terminalUnmatched.add(id);
    } else {
      retried.push([id, attempts + 1]);
    }
  }
  return [terminalUnmatched, retried];
}

// Matches every tag the services issue: partner tags of any length, and numbers with or
// without the `ID` prefix that `domain/tags.ts` gives advices opened outside a scheduled job.
export const creditConfig: ReconciliationConfig = {
  regex: /REM-[A-Za-z0-9]+-[A-Za-z0-9]+-(?:ID)?\d{7,12}-V\d+/,
  getEntries: async (client, bankAccountId) =>
    await client.credit.findMany({
      where: {
        bankAccountId,
        status: BankRecordStatus.UNRECONCILED,
        creditReconciliations: { none: {} },
      },
      select: {
        id: true,
        amount: true,
        detailOne: true,
        detailTwo: true,
        createdAt: true,
        matchAttemptCount: true,
        countedAt: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    }),
  getAdvices: async (client, bankAccountId) =>
    await client.remittance.findMany({
      where: {
        balance: { gt: 0 },
        ...remittancesForTrusteeBankAccount(bankAccountId),
      },
      select: {
        tag: true,
        amount: true,
        balance: true,
        dueBy: true,
      },
    }),
  saveReconciledEntries: async (
    matchedCredits,
    terminalUnmatchedCredits,
    retriedCredits,
    countedIds,
    reconciliation,
    client,
  ) => {
    await client.credit.updateMany({
      where: { id: { in: countedIds } },
      data: { countedAt: reconciliation.timestamp },
    });
    for (const [id, tag] of matchedCredits) {
      await client.creditReconciliation.upsert({
        where: { creditId: id },
        create: {
          creditId: id,
          reconciliationTag: reconciliation.tag,
          remittanceTag: tag,
        },
        update: {},
      });
    }
    await client.credit.updateMany({
      where: { id: { in: Array.from(matchedCredits.keys()) } },
      data: {
        status: BankRecordStatus.RECONCILED,
        matchAttemptCount: 0,
        updatedAt: reconciliation.timestamp,
      },
    });
    await client.credit.updateMany({
      where: { id: { in: Array.from(terminalUnmatchedCredits) } },
      data: {
        status: BankRecordStatus.UNMATCHED,
        matchAttemptCount: MAX_MATCH_ATTEMPTS,
        updatedAt: reconciliation.timestamp,
      },
    });
    for (const [id, matchAttemptCount] of retriedCredits) {
      await client.credit.update({
        where: { id },
        data: { matchAttemptCount, updatedAt: reconciliation.timestamp },
      });
    }
  },
  updateAdvicesAndDonations: async (
    matchedRemittances,
    donationIds,
    reconciliationTimestamp,
    reconciliationTag,
    client,
  ) => {
    for (const [tag, remittance] of matchedRemittances) {
      const status = remittance.balance > 0 ? RemittanceStatus.PARTIAL : RemittanceStatus.RECEIVED;
      await client.remittance.update({
        where: { tag },
        data: {
          balance: remittance.balance,
          status,
          lastReconciliationTag: reconciliationTag,
          receivedAt: status === RemittanceStatus.RECEIVED ? remittance.latestTransactionAt : null,
        },
      });
      if (status === RemittanceStatus.RECEIVED) {
        await client.donation.updateMany({
          where: {
            id: { in: donationIds },
            acknowledgement: { remittanceTag: tag },
          },
          data: {
            status: DonationStatus.REMITTED,
            remittedAt: remittance.latestTransactionAt ?? null,
            lastReconciliationTag: reconciliationTag,
          },
        });
      }
    }
  },
};
export const debitConfig: ReconciliationConfig = {
  regex: /ADV-[A-Za-z0-9]+-[A-Za-z0-9]+-(?:ID)?\d{7,12}-V\d+/,
  getEntries: (client, bankAccountId) =>
    client.debit.findMany({
      where: {
        bankAccountId,
        status: BankRecordStatus.UNRECONCILED,
        debitReconciliations: { none: {} },
      },
      select: {
        id: true,
        amount: true,
        detailOne: true,
        detailTwo: true,
        createdAt: true,
        matchAttemptCount: true,
        countedAt: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    }),
  getAdvices: (client, bankAccountId) =>
    client.settlement.findMany({
      where: {
        trusteeAccountId: bankAccountId,
        balance: { gt: 0 },
      },
      select: {
        tag: true,
        amount: true,
        balance: true,
        dueBy: true,
      },
    }),
  saveReconciledEntries: async (
    matchedDebits,
    terminalUnmatchedDebits,
    retriedDebits,
    countedIds,
    reconciliation,
    client,
  ) => {
    await client.debit.updateMany({
      where: { id: { in: countedIds } },
      data: { countedAt: reconciliation.timestamp },
    });
    for (const [id, tag] of matchedDebits) {
      await client.debitReconciliation.upsert({
        where: { debitId: id },
        create: {
          debitId: id,
          reconciliationTag: reconciliation.tag,
          settlementTag: tag,
        },
        update: {},
      });
    }
    await client.debit.updateMany({
      where: { id: { in: Array.from(matchedDebits.keys()) } },
      data: {
        status: BankRecordStatus.RECONCILED,
        matchAttemptCount: 0,
        updatedAt: reconciliation.timestamp,
      },
    });
    await client.debit.updateMany({
      where: { id: { in: Array.from(terminalUnmatchedDebits) } },
      data: {
        status: BankRecordStatus.UNMATCHED,
        matchAttemptCount: MAX_MATCH_ATTEMPTS,
        updatedAt: reconciliation.timestamp,
      },
    });
    for (const [id, matchAttemptCount] of retriedDebits) {
      await client.debit.update({
        where: { id },
        data: { matchAttemptCount, updatedAt: reconciliation.timestamp },
      });
    }
  },
  updateAdvicesAndDonations: async (
    matchedSettlements,
    donationIds,
    reconciliationTimestamp,
    reconciliationTag,
    client,
  ) => {
    for (const [tag, settlement] of matchedSettlements) {
      const status = settlement.balance > 0 ? SettlementStatus.PARTIAL : SettlementStatus.RELEASED;
      await client.settlement.update({
        where: { tag },
        data: {
          balance: settlement.balance,
          status,
          lastReconciliationTag: reconciliationTag,
          releasedAt: status === SettlementStatus.RELEASED ? settlement.latestTransactionAt : null,
          donations:
            status === SettlementStatus.RELEASED
              ? {
                  updateMany: {
                    where: {
                      id: { in: donationIds },
                      settlementTag: tag,
                    },
                    data: {
                      status: DonationStatus.RELEASED,
                      releasedAt: settlement.latestTransactionAt ?? null,
                      lastReconciliationTag: reconciliationTag,
                    },
                  },
                }
              : undefined,
        },
      });
    }
  },
};
