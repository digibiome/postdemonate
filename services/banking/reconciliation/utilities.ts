import type {
  Advice,
  Entry,
  MatchedEntries,
  MatchingAdvice,
  UnmatchedEntries,
} from '@/services/banking/types';

/** Failed auto-match attempts before a bank record is marked UNMATCHED for manual resolution. */
export const MAX_MATCH_ATTEMPTS = 5;

/**
 * A payment that no advice fits is tried again by the next reconciliations. The last failure
 * marks it UNMATCHED, which leaves it to the staff: further attempts would give the same result.
 */
export function splitFailedEntries(
  failedEntryIds: Iterable<number>,
  entriesById: Map<number, Pick<Entry, 'matchAttemptCount'>>,
): [Set<number>, Array<[number, number]>] {
  const terminalUnmatched = new Set<number>();
  const retried: Array<[number, number]> = [];
  for (const id of failedEntryIds) {
    const attempts = entriesById.get(id)?.matchAttemptCount ?? 0;
    if (attempts + 1 >= MAX_MATCH_ATTEMPTS) {
      terminalUnmatched.add(id);
    } else {
      retried.push([id, attempts + 1]);
    }
  }
  return [terminalUnmatched, retried];
}

/** Advices that no payment of this run has changed yet. */
export function untouchedAdvices(advices: Advice[]): Map<string, MatchingAdvice> {
  return new Map(
    advices.map(({ tag, ...advice }) => [tag, { latestTransactionAt: undefined, ...advice }]),
  );
}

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
): [MatchedEntries, UnmatchedEntries, Map<string, MatchingAdvice>] {
  const matchingAdvices = untouchedAdvices(advices);
  const unmatchedEntries = new Set<number>();
  const matchedEntries = new Map<number, string>();
  for (const entry of entries) {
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
  return [matchedEntries, unmatchedEntries, matchingAdvices];
}
