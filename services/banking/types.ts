import type { Database } from '@/libraries/prisma';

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
  getEntries: (client: Database, bankAccountId: number) => Promise<Entry[]>;
  getAdvices: (client: Database, bankAccountId: number) => Promise<Advice[]>;
  saveReconciledEntries: (
    matchedEntries: MatchedEntries,
    terminalUnmatchedEntries: UnmatchedEntries,
    retriedEntries: RetriedEntries,
    countedEntryIds: number[],
    reconciliation: BankingContext['reconciliation'],
    client: Database,
  ) => Promise<void>;
  updateAdvicesAndDonations: (
    matchedAdvices: Map<string, MatchingAdvice>,
    donationIds: number[],
    reconciliationTimestamp: Date,
    reconciliationTag: string,
    client: Database,
  ) => Promise<void>;
};
