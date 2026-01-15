import { type TransactionClient } from '@/database/resources/internal/prismaNamespace';

export type BankingContext = {
  bankAccount: {
    id: number;
    balance: number;
  };
  reconciliation: {
    timestamp: Date;
    tag: string;
  };
};

export type Entry = {
  id: number;
  amount: number;
  detailOne: string | null;
  detailTwo: string | null;
  createdAt: Date;
};

export interface AdviceDetail {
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

export type ReconciliationConfig = {
  regex: RegExp;
  getEntries: () => Promise<Entry[]>;
  getAdvices: () => Promise<Advice[]>;
  saveReconciledEntries: (
    matchedEntries: MatchedEntries,
    unmatchedEntries: UnmatchedEntries,
    reconciliation: BankingContext['reconciliation'],
    tx: TransactionClient,
  ) => Promise<void>;
  updateAdvicesAndDonations: (
    matchedAdvices: Map<string, MatchingAdvice>,
    reconciliationTimestamp: Date,
    tx: TransactionClient,
  ) => Promise<void>;
};
