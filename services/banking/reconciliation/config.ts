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

export const creditConfig: ReconciliationConfig = {
  regex: /REM-[A-Za-z0-9]{1,6}-[A-Za-z0-9]{1,6}-\d{7,12}-V0/,
  getEntries: async (tx, bankAccountId) =>
    await tx.credit.findMany({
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
      },
      orderBy: {
        createdAt: 'asc',
      },
    }),
  getAdvices: async (tx, bankAccountId) =>
    await tx.remittance.findMany({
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
  saveReconciledEntries: async (matchedCredits, terminalUnmatchedCredits, retriedCredits, reconciliation, tx) => {
    for (const [id, tag] of matchedCredits) {
      await tx.creditReconciliation.upsert({
        where: { creditId: id },
        create: {
          creditId: id,
          reconciliationTag: reconciliation.tag,
          remittanceTag: tag,
        },
        update: {},
      });
    }
    await tx.credit.updateMany({
      where: { id: { in: Array.from(matchedCredits.keys()) } },
      data: {
        status: BankRecordStatus.RECONCILED,
        matchAttemptCount: 0,
        updatedAt: reconciliation.timestamp,
      },
    });
    await tx.credit.updateMany({
      where: { id: { in: Array.from(terminalUnmatchedCredits) } },
      data: {
        status: BankRecordStatus.UNMATCHED,
        matchAttemptCount: MAX_MATCH_ATTEMPTS,
        updatedAt: reconciliation.timestamp,
      },
    });
    for (const [id, matchAttemptCount] of retriedCredits) {
      await tx.credit.update({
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
    tx,
  ) => {
    for (const [tag, remittance] of matchedRemittances) {
      const status =
        remittance.balance > 0
          ? reconciliationTimestamp >= remittance.dueBy
            ? RemittanceStatus.DELAYED
            : RemittanceStatus.INCOMPLETE
          : RemittanceStatus.RECEIVED;
      await tx.remittance.update({
        where: { tag },
        data: {
          balance: remittance.balance,
          status,
          lastReconciliationTag: reconciliationTag,
          receivedAt: status === RemittanceStatus.RECEIVED ? remittance.latestTransactionAt : null,
        },
      });
      if (status !== RemittanceStatus.INCOMPLETE) {
        await tx.donation.updateMany({
          where: {
            id: { in: donationIds },
            acknowledgement: { remittanceTag: tag },
          },
          data: {
            status:
              status === RemittanceStatus.RECEIVED
                ? DonationStatus.REMITTED
                : DonationStatus.DELAYED,
            remittedAt:
              status === RemittanceStatus.RECEIVED ? remittance.latestTransactionAt : null,
            lastReconciliationTag: reconciliationTag,
          },
        });
      }
    }
  },
};
export const debitConfig: ReconciliationConfig = {
  regex: /ADV-[A-Za-z0-9]{1,6}-[A-Za-z0-9]{1,6}-\d{7,12}-V\d+/,
  getEntries: (tx, bankAccountId) =>
    tx.debit.findMany({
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
      },
      orderBy: {
        createdAt: 'asc',
      },
    }),
  getAdvices: (tx, bankAccountId) =>
    tx.settlement.findMany({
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
  saveReconciledEntries: async (matchedDebits, terminalUnmatchedDebits, retriedDebits, reconciliation, tx) => {
    for (const [id, tag] of matchedDebits) {
      await tx.debitReconciliation.upsert({
        where: { debitId: id },
        create: {
          debitId: id,
          reconciliationTag: reconciliation.tag,
          settlementTag: tag,
        },
        update: {},
      });
    }
    await tx.debit.updateMany({
      where: { id: { in: Array.from(matchedDebits.keys()) } },
      data: {
        status: BankRecordStatus.RECONCILED,
        matchAttemptCount: 0,
        updatedAt: reconciliation.timestamp,
      },
    });
    await tx.debit.updateMany({
      where: { id: { in: Array.from(terminalUnmatchedDebits) } },
      data: {
        status: BankRecordStatus.UNMATCHED,
        matchAttemptCount: MAX_MATCH_ATTEMPTS,
        updatedAt: reconciliation.timestamp,
      },
    });
    for (const [id, matchAttemptCount] of retriedDebits) {
      await tx.debit.update({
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
    tx,
  ) => {
    for (const [tag, settlement] of matchedSettlements) {
      const status =
        settlement.balance > 0
          ? reconciliationTimestamp >= settlement.dueBy
            ? SettlementStatus.PENDING
            : SettlementStatus.INCOMPLETE
          : SettlementStatus.RELEASED;
      await tx.settlement.update({
        where: { tag },
        data: {
          balance: settlement.balance,
          status,
          lastReconciliationTag: reconciliationTag,
          releasedAt: status === SettlementStatus.RELEASED ? settlement.latestTransactionAt : null,
          donations:
            status === SettlementStatus.INCOMPLETE
              ? undefined
              : {
                  updateMany: {
                    where: {
                      id: { in: donationIds },
                      settlementTag: tag,
                    },
                    data: {
                      status:
                        status === SettlementStatus.RELEASED
                          ? DonationStatus.RELEASED
                          : DonationStatus.PENDING,
                      releasedAt:
                        status === SettlementStatus.RELEASED
                          ? settlement.latestTransactionAt
                          : null,
                      lastReconciliationTag: reconciliationTag,
                    },
                  },
                },
        },
      });
    }
  },
};
