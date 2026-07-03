import { DomainError } from '@/domain/errors';
import { BankingErrorcode } from '@/domain/errors/banking';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';

export async function resolveMerchantTrusteeAccount(tx: TransactionClient, merchantId: number) {
  const merchant = await tx.merchant.findUnique({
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

export async function verifyBankAccountForReconciliation(
  tx: TransactionClient,
  bankAccountId: number,
) {
  const bankAccount = await tx.bankAccount.findFirst({
    where: { id: bankAccountId },
    select: {
      id: true,
      balance: true,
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
  if (bankAccount === null) throw new DomainError(BankingErrorcode.BANK_ACCOUNT_MISSING);
  const [trusteeship] = bankAccount.trusteeships;
  if (trusteeship === undefined) throw new DomainError(BankingErrorcode.TRUSTEESHIP_MISSING);
  return {
    account: {
      id: bankAccount.id,
      balance: bankAccount.balance,
      reconciliationType: bankAccount.reconciliationType,
    },
    tags: {
      account: bankAccount.tag,
      service: trusteeship.service.tag,
    },
  };
}
