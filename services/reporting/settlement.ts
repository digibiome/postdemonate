import 'server-only';
import { prisma } from '@/libraries/prisma';

export async function readSettlementAdvice(tag: string) {
  return await prisma.settlement.findUnique({
    where: { tag },
    select: {
      tag: true,
      currency: true,
      amount: true,
      balance: true,
      count: true,
      status: true,
      createdAt: true,
      dueBy: true,
      releasedAt: true,
      paymentSchedule: { select: { tag: true } },
      charity: { select: { name: true, tag: true } },
      remittanceSettlements: {
        orderBy: { remittanceTag: 'asc' },
        select: { remittance: { select: { tag: true, merchant: { select: { name: true } } } } },
      },
      donations: {
        orderBy: { id: 'asc' },
        select: {
          tag: true,
          amount: true,
          createdAt: true,
          status: true,
          partnership: {
            select: {
              merchant: { select: { name: true } },
              campaign: { select: { name: true } },
            },
          },
        },
      },
      debitReconciliations: {
        orderBy: { id: 'asc' },
        select: {
          debit: { select: { amount: true, createdAt: true } },
          reconciliation: { select: { tag: true, createdAt: true } },
        },
      },
    },
  });
}

export async function readPaymentSchedule(tag: string) {
  return await prisma.paymentSchedule.findUnique({
    where: { tag },
    select: {
      tag: true,
      currency: true,
      amount: true,
      count: true,
      createdAt: true,
      trusteeAccount: { select: { tag: true } },
      settlements: {
        orderBy: { tag: 'asc' },
        select: {
          tag: true,
          amount: true,
          balance: true,
          count: true,
          status: true,
          dueBy: true,
          releasedAt: true,
          charity: { select: { name: true } },
          donations: { select: { tag: true } },
        },
      },
    },
  });
}
