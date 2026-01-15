import { DomainError } from '@/domain/errors';
import { BankingErrorcode } from '@/domain/errors/banking';
import { prisma } from '@/libraries/prisma';

export async function verifyBankAccountForReconciliation() {
  const bankAccount = await prisma.bankAccount.findFirst({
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
