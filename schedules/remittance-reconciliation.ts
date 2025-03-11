import { prisma, scheduler } from '@/libraries/globals';
import {
  AcknowledgementStatus,
  BankRecordStatus,
  DonationStatus,
  Ledger,
  Prisma,
  RemittanceStatus,
} from '@prisma/client';

export function remittanceReconciliation(remittanceReconciliationFrequency: string) {
  scheduler.add(`rem-rec`, remittanceReconciliationFrequency, async () => {
    const unreconciledBankRecords = await prisma.bankRecord.findMany({
      where: {
        ledger: Ledger.CREDIT,
        status: BankRecordStatus.UNRECONCILED,
      },
    });
    const unreconciledRemittances = await prisma.remittance.findMany({
      where: {
        status: RemittanceStatus.NOTIFIED,
      },
    });

    const reconciledRecords: Prisma.RemittanceRecordCreateManyInput[] = [];
    for (const rec of unreconciledBankRecords) {
      for (const rem of unreconciledRemittances) {
        const detail = rec.detailOne || '' + rec.detailTwo || '';
        if (detail.includes(`${rem.id}`)) {
          reconciledRecords.push({
            id: rec.id,
            remittanceId: rem.id,
          });
        }
      }
    }
    await prisma.remittanceRecord.createMany({
      data: reconciledRecords,
    });
    await prisma.bankRecord.updateMany({
      where: {
        id: { in: reconciledRecords.flatMap(({ id }) => id) },
      },
      data: {
        status: BankRecordStatus.RECONCILED,
      },
    });
    await prisma.remittance.updateMany({
      where: {
        id: { in: reconciledRecords.flatMap(({ remittanceId }) => remittanceId) },
      },
      data: {
        status: RemittanceStatus.RECEIVED,
      },
    });
    await prisma.acknowledgement.updateMany({
      where: {
        remittanceId: { in: reconciledRecords.flatMap(({ remittanceId }) => remittanceId) },
      },
      data: {
        status: AcknowledgementStatus.REMITTED,
      },
    });
    await prisma.donation.updateMany({
      where: {
        acknowledgement: {
          remittance: {
            status: RemittanceStatus.RECEIVED,
          },
        },
      },
      data: {
        status: DonationStatus.REMITTED,
      },
    });
  });
}
