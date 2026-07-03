import { verifyBankAccountForReconciliation } from '@/domain/verification/banking';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { formatTimestamp } from '@/domain/tags';
import type {
  Advice,
  MatchedEntries,
  UnmatchedEntries,
  MatchingAdvice,
  BankingContext,
} from '@/services/banking/types';

export function matchEntriesToAdvices(
  entries: {
    id: number;
    amount: number;
    detailOne: string | null;
    detailTwo: string | null;
    createdAt: Date;
  }[],
  advices: Advice[],
  regex: RegExp,
): [MatchedEntries, UnmatchedEntries, Map<string, MatchingAdvice>, number] {
  const matchingAdvices = new Map(
    advices.map(({ tag, ...advice }) => [
      tag,
      { latestTransactionAt: undefined, ...advice } as MatchingAdvice,
    ]),
  );
  const unmatchedEntries = new Set<number>();
  const matchedEntries = new Map<number, string>();
  let columnTotal = 0;
  for (const entry of entries) {
    columnTotal += entry.amount;
    const bankDetail = (entry.detailOne || '') + (entry.detailTwo || '');
    const tagMatches = bankDetail.match(regex);
    if (tagMatches === null) {
      unmatchedEntries.add(entry.id);
      continue;
    }
    const adviceTag = tagMatches[0];
    const adviceMatch = matchingAdvices.get(adviceTag);
    if (adviceMatch === undefined) {
      unmatchedEntries.add(entry.id);
      continue;
    }
    if (entry.amount > adviceMatch.balance) {
      unmatchedEntries.add(entry.id);
      continue;
    }
    matchedEntries.set(entry.id, adviceTag);
    adviceMatch.balance -= entry.amount;
    adviceMatch.latestTransactionAt = entry.createdAt;
    matchingAdvices.set(adviceTag, adviceMatch);
  }
  return [matchedEntries, unmatchedEntries, matchingAdvices, columnTotal];
}
export async function prepareBankingContext(
  tx: TransactionClient,
  bankAccountId: number,
  timestamp = new Date(),
): Promise<BankingContext> {
  const { tags, account } = await verifyBankAccountForReconciliation(tx, bankAccountId);
  const reconciliation = {
    timestamp,
    tag: `REC-${tags.service}-${tags.account}-${formatTimestamp(timestamp)}-V0`,
  }; // reconciliation identifier is time-derived and unique per run
  return {
    bankAccount: account,
    reconciliation,
  };
}
