import { prisma, scheduler } from '@/libraries/globals';
import {
  BankRecordStatus,
  DonationStatus,
  Ledger,
  Prisma,
  SettlementScheduleStatus,
  SettlementStatus,
} from '@prisma/client';

export function settlementReconciliation(settlementReconciliationFrequency: string) {
  scheduler.add(`set-rec`, settlementReconciliationFrequency, async () => {
    const unreconciledBankRecords = await prisma.bankRecord.findMany({
      where: {
        ledger: Ledger.DEBIT,
        status: BankRecordStatus.UNRECONCILED,
      },
    });
    const unreconciledSettlementSchedules = await prisma.settlementSchedule.findMany({
      where: {
        status: SettlementScheduleStatus.NOTIFIED,
      },
    });

    let reconciledRecords: Prisma.SettlementRecordCreateManyInput[] = [];
    for (const rec of unreconciledBankRecords) {
      for (const stl of unreconciledSettlementSchedules) {
        const detail = rec.detailOne || '' + rec.detailTwo || '';
        if (detail.includes(`${stl.id}`)) {
          reconciledRecords.push({
            id: rec.id,
            settlementScheduleId: stl.id,
          });
        }
      }
    }
    await prisma.settlementRecord.createMany({
      data: reconciledRecords,
    });
    await prisma.bankRecord.updateMany({
      where: {
        id: {
          in: reconciledRecords.flatMap(({ id }) => id),
        },
      },
      data: {
        status: BankRecordStatus.RECONCILED,
      },
    });
    await prisma.settlementSchedule.updateMany({
      where: {
        id: {
          in: reconciledRecords.flatMap(({ settlementScheduleId }) => settlementScheduleId),
        },
      },
      data: {
        status: SettlementScheduleStatus.RELEASED,
      },
    });
    await prisma.settlement.updateMany({
      where: {
        settlementSchedules: {
          some: {
            id: {
              in: reconciledRecords.flatMap(({ settlementScheduleId }) => settlementScheduleId),
            },
          },
        },
      },
      data: {
        status: SettlementStatus.RELEASED,
      },
    });
    await prisma.donation.updateMany({
      where: {
        settlementScheduleId: {
          in: reconciledRecords.flatMap(({ settlementScheduleId }) => settlementScheduleId),
        },
      },
      data: {
        status: DonationStatus.RELEASED,
      },
    });
  });
}
