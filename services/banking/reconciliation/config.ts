import { prisma } from '@/libraries/prisma';
import {
  BankRecordStatus,
  DonationStatus,
  RemittanceStatus,
  SettlementStatus,
} from '@/database/resources/enums';
import type { ReconciliationConfig } from '@/services/banking/types';

export const creditConfig: ReconciliationConfig = {
  regex: /REM-[A-Za-z0-9]{1,6}-[A-Za-z0-9]{1,6}-\d{7,12}-V0/,
  getEntries: async () =>
    await prisma.credit.findMany({
      where: { status: BankRecordStatus.UNRECONCILED },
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
  getAdvices: async () =>
    await prisma.remittance.findMany({
      where: {
        balance: { gt: 0 },
      },
      select: {
        tag: true,
        amount: true,
        balance: true,
        dueBy: true,
      },
    }),
  saveReconciledEntries: async (matchedCredits, unmatchedCredits, reconciliation, tx) => {
    await tx.creditReconciliation.createMany({
      data: Array.from(matchedCredits, ([id, tag]) => ({
        creditId: id,
        reconciliationTag: reconciliation.tag,
        remittanceTag: tag,
        timestamp: reconciliation.timestamp,
      })),
    });
    await tx.credit.updateMany({
      data: [
        {
          where: { id: { in: Array.from(matchedCredits.keys()) } },
          data: { status: BankRecordStatus.RECONCILED, updatedAt: reconciliation.timestamp },
        },
        {
          where: { id: { in: Array.from(unmatchedCredits) } },
          data: { status: BankRecordStatus.UNMATCHED, updatedAt: reconciliation.timestamp },
        },
      ],
    });
  },
  updateAdvicesAndDonations: async (matchedRemittances, reconciliationTimestamp, tx) => {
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
          receivedAt:
            status === RemittanceStatus.RECEIVED ? remittance.latestTransactionAt : undefined,
        },
      });
      if (status !== RemittanceStatus.INCOMPLETE) {
        await tx.donation.updateMany({
          where: {
            acknowledgement: { remittanceTag: tag },
          },
          data: {
            status:
              status === RemittanceStatus.RECEIVED
                ? DonationStatus.REMITTED
                : DonationStatus.DELAYED,
            remittedAt:
              status === RemittanceStatus.RECEIVED ? remittance.latestTransactionAt : undefined,
          },
        });
      }
    }
  },
};
export const debitConfig: ReconciliationConfig = {
  regex: /PAY-[A-Za-z0-9]{1,6}-[A-Za-z0-9]{1,6}-\d{7,12}-V0/,
  getEntries: () =>
    prisma.debit.findMany({
      where: { status: BankRecordStatus.UNRECONCILED },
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
  getAdvices: () =>
    prisma.settlement.findMany({
      where: {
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
    await tx.debitReconciliation.createMany({
      data: Array.from(matchedDebits, ([id, tag]) => ({
        debitId: id,
        reconciliationTag: reconciliation.tag,
        settlementTag: tag,
        timestamp: reconciliation.timestamp,
      })),
    });
    await tx.debit.updateMany({
      data: [
        {
          where: { id: { in: Array.from(matchedDebits.keys()) } },
          data: { status: BankRecordStatus.RECONCILED, updatedAt: reconciliation.timestamp },
        },
        {
          where: { id: { in: Array.from(unmatchedDebits) } },
          data: { status: BankRecordStatus.UNMATCHED, updatedAt: reconciliation.timestamp },
        },
      ],
    });
  },
  updateAdvicesAndDonations: async (matchedSettlements, reconciliationTimestamp, tx) => {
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
          releasedAt:
            status === SettlementStatus.RELEASED ? settlement.latestTransactionAt : undefined,
          donations:
            status === SettlementStatus.INCOMPLETE
              ? undefined
              : {
                  updateMany: {
                    where: {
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
                          : undefined,
                    },
                  },
                },
        },
      });
    }
  },
};
