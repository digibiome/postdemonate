export type SettlementAdvicePlanItem = {
  tag: string;
  charityId: number;
  charityTag: string;
  currency: 'MYR';
  amount: number;
  count: number;
  dueBy: string;
  donationIds: number[];
  remittanceTags: string[];
};

export type SettlementIssuancePlanData = {
  bankAccountId: number;
  paymentSchedule: null | {
    tag: string;
    scheduledJobId: string;
    currency: 'MYR';
    amount: number;
    count: number;
    createdAt: string;
  };
  advices: SettlementAdvicePlanItem[];
};
