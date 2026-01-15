import { prisma } from '@/libraries/prisma';
import { creditConfig, debitConfig } from '@/services/banking/reconciliation/config';
import {
  matchEntriesToAdvices,
  prepareBankingContext,
} from '@/services/banking/reconciliation/utilities';

export async function reconcile() {
  const { bankAccount, reconciliation } = await prepareBankingContext();
  // tallying credits
  const unreconciledCredits = await creditConfig.getEntries();
  const unreconciledRemittances = await creditConfig.getAdvices();
  const [matchedCredits, unmatchedCredits, remittances, totalCredited] = matchEntriesToAdvices(
    unreconciledCredits,
    unreconciledRemittances,
    creditConfig.regex,
  );
  // tallying debits
  const unreconciledDebits = await debitConfig.getEntries();
  const unreconciledSettlements = await debitConfig.getAdvices();
  const [matchedDebits, unmatchedDebits, settlements, totalDebited] = matchEntriesToAdvices(
    unreconciledDebits,
    unreconciledSettlements,
    creditConfig.regex,
  );
  // balancing account
  const closingBalance = bankAccount.balance + totalCredited - totalDebited;
  // record banking reconciliation
  await prisma.$transaction(async (tx) => {
    await tx.bankAccount.update({
      where: { id: bankAccount.id },
      data: {
        balance: closingBalance,
        reconciliations: {
          create: {
            tag: reconciliation.tag,
            reconciledRecords: matchedCredits.size + matchedDebits.size,
            unreconciledRecords: unmatchedCredits.size + unmatchedDebits.size,
            openingBalance: bankAccount.balance,
            closingBalance,
            createdAt: reconciliation.timestamp,
          },
        },
      },
    });
    // save all credit & debit scanned entries
    await creditConfig.saveReconciledEntries(matchedCredits, unmatchedCredits, reconciliation, tx);
    await debitConfig.saveReconciledEntries(matchedDebits, unmatchedDebits, reconciliation, tx);
  });
  // update all remittances & advices
  await prisma.$transaction(async (tx) => {
    await creditConfig.updateAdvicesAndDonations(remittances, reconciliation.timestamp, tx);
    await debitConfig.updateAdvicesAndDonations(settlements, reconciliation.timestamp, tx);
  });
}
