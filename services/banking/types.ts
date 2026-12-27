import { type TransactionClient } from '@/database/resources/internal/prismaNamespace';

export type BankingContext = {
  bankAccount: {
    id: number;
    balance: number;
    reconciliationType: 'AUTO' | 'MANUAL';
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
  matchAttemptCount: number;
  countedAt: Date | null;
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
export type RetriedEntries = Array<[number, number]>;

export type ReconciliationConfig = {
  regex: RegExp;
  getEntries: (tx: TransactionClient, bankAccountId: number) => Promise<Entry[]>;
  getAdvices: (tx: TransactionClient, bankAccountId: number) => Promise<Advice[]>;
  saveReconciledEntries: (
    matchedEntries: MatchedEntries,
    terminalUnmatchedEntries: UnmatchedEntries,
    retriedEntries: RetriedEntries,
    countedEntryIds: number[],
    reconciliation: BankingContext['reconciliation'],
    tx: TransactionClient,
  ) => Promise<void>;
  updateAdvicesAndDonations: (
    matchedAdvices: Map<string, MatchingAdvice>,
    donationIds: number[],
    reconciliationTimestamp: Date,
    reconciliationTag: string,
    tx: TransactionClient,
  ) => Promise<void>;
};

export type ScheduledMatchingAdvice = {
  tag: string;
  amount: number;
  balance: number;
  dueBy: string;
  latestTransactionAt?: string;
};

export type ReconciliationPlan = {
  bankAccount: {
    id: number;
    openingBalance: number;
    closingBalance: number;
  };
  reconciliation: {
    tag: string;
    timestamp: string;
  };
  credits: {
    matched: Array<[number, string]>;
    unmatched: number[];
    terminalUnmatched: number[];
    retried: Array<[number, number]>;
    /** Entries this run adds to the balance. Plans saved before this was recorded lack it. */
    counted?: number[];
    advices: ScheduledMatchingAdvice[];
    touchedAdviceTags: string[];
    donationIds: number[];
  };
  debits: {
    matched: Array<[number, string]>;
    unmatched: number[];
    terminalUnmatched: number[];
    retried: Array<[number, number]>;
    /** Entries this run adds to the balance. Plans saved before this was recorded lack it. */
    counted?: number[];
    advices: ScheduledMatchingAdvice[];
    touchedAdviceTags: string[];
    donationIds: number[];
  };
};
