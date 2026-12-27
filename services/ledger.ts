import 'server-only';
import { prisma } from '@/libraries/prisma';
import { OrgType } from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';

const DEFAULT_PAGE_SIZE = 20;

// Days without donations used to leave RM 0.00 credits, which are not movements of money.
const MOVES_MONEY = { amount: { not: 0 } };

type LedgerMovement = {
  key: string;
  id: number;
  type: 'CREDIT' | 'DEBIT';
  amount: number;
  createdAt: Date;
  status: string;
  reconciliationTag: string | null;
};

export async function getTrusteeAccountWithClient(client: TransactionClient) {
  return await client.bankAccount.findFirst({
    where: { org: { type: OrgType.Trustee } },
    select: { id: true, tag: true, balance: true },
  });
}

export async function getTrusteeAccount() {
  return await getTrusteeAccountWithClient(prisma);
}

export async function countLedgerEntriesWithClient(
  client: TransactionClient,
  bankAccountId: number,
) {
  const [credits, debits] = await Promise.all([
    client.credit.count({ where: { bankAccountId, ...MOVES_MONEY } }),
    client.debit.count({ where: { bankAccountId, ...MOVES_MONEY } }),
  ]);

  return credits + debits;
}

export async function countLedgerEntries(bankAccountId: number) {
  return await countLedgerEntriesWithClient(prisma, bankAccountId);
}

// Merges the trustee account's credits and debits into one newest-first page.
// Over-fetching the top (skip + pageSize) rows from each table is enough because
// the first N of the merged list is always contained in the first N of each source.
export async function getLedgerPageWithClient(
  client: TransactionClient,
  bankAccountId: number,
  page: number,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<LedgerMovement[]> {
  const skip = Math.max(page - 1, 0) * pageSize;
  const window = skip + pageSize;

  const [credits, debits] = await Promise.all([
    client.credit.findMany({
      where: { bankAccountId, ...MOVES_MONEY },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: window,
      select: {
        id: true,
        amount: true,
        createdAt: true,
        status: true,
        creditReconciliations: { select: { reconciliationTag: true } },
      },
    }),
    client.debit.findMany({
      where: { bankAccountId, ...MOVES_MONEY },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: window,
      select: {
        id: true,
        amount: true,
        createdAt: true,
        status: true,
        debitReconciliations: { select: { reconciliationTag: true } },
      },
    }),
  ]);

  const movements: LedgerMovement[] = [
    ...credits.map((credit) => ({
      key: `credit-${credit.id}`,
      id: credit.id,
      type: 'CREDIT' as const,
      amount: credit.amount,
      createdAt: credit.createdAt,
      status: credit.status,
      reconciliationTag: credit.creditReconciliations[0]?.reconciliationTag ?? null,
    })),
    ...debits.map((debit) => ({
      key: `debit-${debit.id}`,
      id: debit.id,
      type: 'DEBIT' as const,
      amount: debit.amount,
      createdAt: debit.createdAt,
      status: debit.status,
      reconciliationTag: debit.debitReconciliations[0]?.reconciliationTag ?? null,
    })),
  ];

  movements.sort((a, b) => {
    const byDate = b.createdAt.getTime() - a.createdAt.getTime();
    if (byDate !== 0) return byDate;
    if (a.type !== b.type) return a.type === 'CREDIT' ? -1 : 1;
    return b.id - a.id;
  });

  return movements.slice(skip, skip + pageSize);
}

export async function getLedgerPage(
  bankAccountId: number,
  page: number,
  pageSize = DEFAULT_PAGE_SIZE,
) {
  return await getLedgerPageWithClient(prisma, bankAccountId, page, pageSize);
}
