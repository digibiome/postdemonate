import { DomainError } from '@/domain/errors';
import { BankingErrorCode } from '@/domain/errors/banking';
import type { Database } from '@/libraries/prisma';

export async function resolveMerchantTrusteeAccount(client: Database, merchantId: number) {
  const merchant = await client.merchant.findUnique({
    where: { id: merchantId },
    select: {
      partnerships: {
        select: {
          service: {
            select: {
              trusteeships: {
                where: { bankAccountId: { not: null } },
                select: { bankAccountId: true },
              },
            },
          },
        },
      },
    },
  });
  const accountIds = new Set(
    merchant?.partnerships.flatMap(({ service }) =>
      service.trusteeships.flatMap(({ bankAccountId }) =>
        bankAccountId === null ? [] : [bankAccountId],
      ),
    ) ?? [],
  );
  if (accountIds.size !== 1) {
    throw new Error(
      `Merchant ${merchantId} must resolve to exactly one trustee bank account; found ${accountIds.size}`,
    );
  }
  return accountIds.values().next().value as number;
}

export function remittancesForTrusteeBankAccount(bankAccountId: number) {
  return {
    merchant: {
      partnerships: {
        some: {
          service: {
            trusteeships: {
              some: { bankAccountId },
            },
          },
        },
      },
    },
  };
}

export async function verifyBankAccountForReconciliation(client: Database, bankAccountId: number) {
  const bankAccount = await client.bankAccount.findFirst({
    where: { id: bankAccountId },
    select: {
      id: true,
      balance: true,
      lastReconciliationTag: true,
      tag: true,
      reconciliationType: true,
      trusteeships: {
        select: {
          service: {
            select: {
              tag: true,
            },
          },
        },
      },
    },
  });
  if (bankAccount === null) throw new DomainError(BankingErrorCode.BANK_ACCOUNT_MISSING);
  const [trusteeship] = bankAccount.trusteeships;
  if (trusteeship === undefined) throw new DomainError(BankingErrorCode.TRUSTEESHIP_MISSING);
  return {
    account: {
      id: bankAccount.id,
      balance: bankAccount.balance,
      lastReconciliationTag: bankAccount.lastReconciliationTag,
      reconciliationType: bankAccount.reconciliationType,
    },
    tags: {
      account: bankAccount.tag,
      service: trusteeship.service.tag,
    },
  };
}
