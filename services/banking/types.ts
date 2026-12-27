export type Entry = {
  id: number;
  amount: number;
  detailOne: string | null;
  detailTwo: string | null;
  createdAt: Date;
  matchAttemptCount: number;
  countedAt: Date | null;
};

interface AdviceDetail {
  amount: number;
  balance: number;
  dueBy: Date;
}
export interface Advice extends AdviceDetail {
  tag: string;
}
export interface MatchingAdvice extends AdviceDetail {
  latestTransactionAt: Date | undefined;
}

export type MatchedEntries = Map<number, string>;
export type UnmatchedEntries = Set<number>;
