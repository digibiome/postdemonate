import 'server-only';
import { prisma } from '@/libraries/prisma';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';

const donationSelect = {
  tag: true,
  amount: true,
  createdAt: true,
  status: true,
  partnership: {
    select: {
      merchant: { select: { name: true } },
      campaign: { select: { name: true, charity: { select: { name: true } } } },
    },
  },
} as const;

export async function readAcknowledgementReport(tag: string) {
  return await prisma.acknowledgement.findUnique({
    where: { tag },
    select: {
      tag: true,
      amount: true,
      count: true,
      createdAt: true,
      closedAt: true,
      status: true,
      partnership: { select: { merchant: { select: { name: true } } } },
      remittance: { select: { tag: true } },
      donations: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], select: donationSelect },
    },
  });
}

export async function readRemittanceReport(tag: string) {
  return await prisma.remittance.findUnique({
    where: { tag },
    select: {
      tag: true,
      amount: true,
      balance: true,
      count: true,
      currency: true,
      status: true,
      createdAt: true,
      issuedAt: true,
      dueBy: true,
      receivedAt: true,
      merchant: { select: { name: true } },
      acknowledgements: {
        orderBy: { id: 'asc' },
        select: { tag: true, donations: { orderBy: { id: 'asc' }, select: donationSelect } },
      },
    },
  });
}

export async function readRemittanceReminder(tag: string) {
  return await prisma.remittanceSupplementary.findUnique({
    where: { tag },
    select: {
      tag: true,
      balance: true,
      createdAt: true,
      remittance: {
        select: {
          tag: true,
          dueBy: true,
          merchant: { select: { name: true } },
          acknowledgements: {
            select: { donations: { orderBy: { id: 'asc' }, select: donationSelect } },
          },
        },
      },
    },
  });
}

export async function readReconciliationReportWithClient(client: TransactionClient, tag: string) {
  return await client.reconciliation.findUnique({
    where: { tag },
    select: {
      tag: true,
      createdAt: true,
      openingBalance: true,
      closingBalance: true,
      reconciledRecords: true,
      unreconciledRecords: true,
      bankAccount: { select: { tag: true } },
      creditReconciliations: {
        orderBy: { id: 'asc' },
        select: {
          note: true,
          credit: {
            select: { id: true, amount: true, createdAt: true, detailOne: true, detailTwo: true },
          },
          remittance: {
            select: {
              tag: true,
              merchant: { select: { name: true } },
              acknowledgements: { select: { donations: { select: { tag: true } } } },
            },
          },
        },
      },
      debitReconciliations: {
        orderBy: { id: 'asc' },
        select: {
          note: true,
          debit: {
            select: { id: true, amount: true, createdAt: true, detailOne: true, detailTwo: true },
          },
          settlement: {
            select: {
              tag: true,
              charity: { select: { name: true } },
              donations: { select: { tag: true } },
            },
          },
        },
      },
    },
  });
}

export async function readReconciliationReport(tag: string) {
  return await readReconciliationReportWithClient(prisma, tag);
}
