import { z } from 'zod';

const settlementAdviceSchema = z.object({
  tag: z.string(),
  charityId: z.int(),
  charityTag: z.string(),
  currency: z.literal('MYR'),
  amount: z.int(),
  count: z.int(),
  dueBy: z.string(),
  donationIds: z.array(z.int()),
  remittanceTags: z.array(z.string()),
});

/** Stored with jobs, so a change has to keep reading the plans already in the database. */
export const settlementIssuancePlanSchema = z.object({
  bankAccountId: z.int(),
  /** Null when no donation is ready to be paid. There are no advices then. */
  paymentSchedule: z.nullable(
    z.object({
      tag: z.string(),
      scheduledJobId: z.string(),
      currency: z.literal('MYR'),
      amount: z.int(),
      count: z.int(),
      createdAt: z.string(),
    }),
  ),
  advices: z.array(settlementAdviceSchema),
});

export type SettlementIssuancePlanData = z.infer<typeof settlementIssuancePlanSchema>;
