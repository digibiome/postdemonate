import { DomainError } from '@/domain/errors';
import { BankingErrorcode } from '@/domain/errors/banking';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';

export async function verifyBankAccountForReconciliation(
  tx: TransactionClient,
  bankAccountId?: number,
) {
  const bankAccount = await tx.bankAccount.findFirst({
    where: bankAccountId === undefined ? undefined : { id: bankAccountId },
    select: {
      id: true,
      balance: true,
      tag: true,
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
    },
    tags: {
      account: bankAccount.tag,
      service: trusteeship.service.tag,
    },
  };
}
