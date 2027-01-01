import { z } from 'zod';

// Stored with jobs, so a change has to keep reading the plans that are already in the database.

const adviceSchema = z.object({
  tag: z.string(),
  amount: z.int(),
  balance: z.int(),
  dueBy: z.string(),
  latestTransactionAt: z.string().optional(),
});

/** What a reconciliation does with the payments of one direction. */
const reconciliationSideSchema = z.object({
  /** Bank record IDs with the tag of the advice they pay. */
  matched: z.array(z.tuple([z.int(), z.string()])),
  unmatched: z.array(z.int()),
  terminalUnmatched: z.array(z.int()),
  /** Bank record IDs with their number of attempts after this run. */
  retried: z.array(z.tuple([z.int(), z.int()])),
  /** Entries this run adds to the balance. Plans saved before this was recorded lack it. */
  counted: z.array(z.int()).optional(),
  advices: z.array(adviceSchema),
  touchedAdviceTags: z.array(z.string()),
  donationIds: z.array(z.int()),
});

export const reconciliationPlanSchema = z.object({
  bankAccount: z.object({
    id: z.int(),
    openingBalance: z.int(),
    closingBalance: z.int(),
    /** The account's previous reconciliation. Plans saved before this was recorded lack it. */
    lastReconciliationTag: z.string().nullable().optional(),
  }),
  reconciliation: z.object({ tag: z.string(), timestamp: z.string() }),
  credits: reconciliationSideSchema,
  debits: reconciliationSideSchema,
});

export type ScheduledMatchingAdvice = z.infer<typeof adviceSchema>;
export type ReconciliationSidePlan = z.infer<typeof reconciliationSideSchema>;
export type ReconciliationPlan = z.infer<typeof reconciliationPlanSchema>;
