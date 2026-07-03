import {
  BankRecordStatus,
  DonationStatus,
  RemittanceStatus,
  SettlementStatus,
} from '@/database/resources/enums';
import { remittancesForTrusteeBankAccount } from '@/domain/verification/banking';
import type { ReconciliationConfig } from '@/services/banking/types';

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
  saveReconciledEntries: async (matchedCredits, unmatchedCredits, reconciliation, tx) => {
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
      data: { status: BankRecordStatus.RECONCILED, updatedAt: reconciliation.timestamp },
    });
    await tx.credit.updateMany({
      where: { id: { in: Array.from(unmatchedCredits) } },
      data: { status: BankRecordStatus.UNMATCHED, updatedAt: reconciliation.timestamp },
    });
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
  saveReconciledEntries: async (matchedDebits, unmatchedDebits, reconciliation, tx) => {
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
      data: { status: BankRecordStatus.RECONCILED, updatedAt: reconciliation.timestamp },
    });
    await tx.debit.updateMany({
      where: { id: { in: Array.from(unmatchedDebits) } },
      data: { status: BankRecordStatus.UNMATCHED, updatedAt: reconciliation.timestamp },
    });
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
