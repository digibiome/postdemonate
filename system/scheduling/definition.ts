import type { z } from 'zod';
import type { PrismaClient } from '@/database/resources/client';
import type { ScheduledJobType } from '@/database/resources/enums';
import type { ScheduledJobRunModel } from '@/database/resources/models/ScheduledJobRun';
import type { Database } from '@/libraries/prisma';
import type { ScheduledMerchant, ScheduledTrusteeAccount } from '@/system/scheduling/schedules';
import {
  completeJob,
  markJobRunning,
  markJobVerifying,
  setJobResult,
} from '@/repositories/scheduled-job';
import { log } from '@/system/telemetry';

/**
 * One durable step of a scheduled job. Every phase is idempotent and verifies
 * its writes, so a workflow may retry or replay any phase safely.
 */
export type JobPhase =
  | 'execute'
  | 'complete'
  | 'reconciliation-header'
  | 'reconciliation-credits'
  | 'reconciliation-debits'
  | 'reconciliation-advices'
  | 'reconciliation-complete'
  | 'preliminary-finalize'
  | 'mark-overdue'
  | 'overdue-complete';

/** What a job runs for. Its ID is part of the job's stored input under this name. */
export type JobTarget = 'partnershipId' | 'merchantId' | 'bankAccountId';

export type JobInput<Type extends string = string, Target extends JobTarget = JobTarget> = {
  type: Type;
  key: string;
  jobId: string;
  entityKey: string;
  scheduledAt: string;
} & Record<Target, number>;

export type JobContext<Input, Plan> = {
  client: PrismaClient;
  /** The stored job as it was when the step started. */
  job: ScheduledJobRunModel & { planJson: string };
  input: Input;
  plan: Plan;
};

type ScheduleOf<Owner> = {
  /** The cron expression, or undefined when the job is switched off for this owner. */
  frequency: (owner: Owner) => string | undefined;
  /** Who the job runs for when it is due, with the key that names each run in its input. */
  tasks: (owner: Owner) => { id: number; key: string }[];
};

/** Everything about one kind of job. See `system/scheduling/jobs/index.ts` for all of them. */
export type JobDefinition<
  Type extends string = string,
  Target extends JobTarget = JobTarget,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- erased when jobs share a list
  Plan extends { version: 1; type: Type } = any,
> = {
  type: Type;
  /** Its type in the database. */
  recordType: ScheduledJobType;
  /** Part of the job's ID, so it must never change. */
  code: string;
  /** Its name in the staff controls. */
  title: string;
  target: Target;
  schedule:
    | ({ owner: 'merchant' } & ScheduleOf<ScheduledMerchant>)
    | ({ owner: 'trustee' } & ScheduleOf<ScheduledTrusteeAccount>);
  /** Jobs of one minute and entity start in this order, so that payments exist before matching. */
  dispatchOrder: 'first' | 'after-issuing' | 'after-payments';
  /** Reads stored plans, also those that an earlier version saved. */
  plan: z.ZodType<Plan>;
  /** Decides what the job will do. The result is stored and never changes. */
  prepare: (
    client: Database,
    input: JobInput<NoInfer<Type>, NoInfer<Target>>,
  ) => Promise<Omit<NoInfer<Plan>, 'version' | 'type'>>;
  /** The job's steps, in order. */
  steps: Partial<Record<JobPhase, (context: ContextOf<Type, Target, Plan>) => Promise<void>>>;
  /** Whether this plan can do without a step. */
  skips?: (plan: Plan, phase: JobPhase) => boolean;
};

// Without inference, so that TypeScript takes the types from the fields that state them.
type ContextOf<Type extends string, Target extends JobTarget, Plan> = JobContext<
  JobInput<NoInfer<Type>, NoInfer<Target>>,
  NoInfer<Plan>
>;

/** Describes a job that works in steps of its own. */
export function defineSteppedJob<
  const Type extends string,
  const Target extends JobTarget,
  Plan extends { version: 1; type: Type },
>(definition: JobDefinition<Type, Target, Plan>) {
  return definition;
}

/** What verification expected and what it found in the database, for the log. */
type VerifiedCounts = {
  expected: Record<string, number>;
  actual: Record<string, number>;
};

/** Describes a job that does all its work at once, and then checks it. */
export function defineJob<
  const Type extends string,
  const Target extends JobTarget,
  Plan extends { version: 1; type: Type },
>({
  run,
  verify,
  ...definition
}: Omit<JobDefinition<Type, Target, Plan>, 'steps' | 'skips'> & {
  /** Carries out the plan, and returns the key of what it produced. */
  run: (context: ContextOf<Type, Target, Plan>) => Promise<string>;
  /** Compares the database with the plan. Throws when they differ. */
  verify: (context: ContextOf<Type, Target, Plan>, resultKey: string) => Promise<VerifiedCounts>;
}): JobDefinition<Type, Target, Plan> {
  async function verifyResult(context: ContextOf<Type, Target, Plan>) {
    const { client, input } = context;
    const job = await client.scheduledJobRun.findUniqueOrThrow({ where: { id: input.jobId } });
    if (job.resultKey === null) throw new Error(`Scheduled job ${job.id} has no result`);
    const { expected, actual } = await verify(context, job.resultKey);
    log.info('scheduled job result verified', {
      jobId: job.id,
      type: job.type,
      phase: job.status,
      failureCount: job.failureCount,
      expectedCounts: expected,
      actualCounts: actual,
      verificationErrors: [],
    });
  }

  return {
    ...definition,
    steps: {
      async execute(context) {
        const { client, input } = context;
        await markJobRunning(client, input.jobId, new Date(input.scheduledAt));
        await setJobResult(client, input.jobId, await run(context));
        await verifyResult(context);
        await markJobVerifying(client, input.jobId);
      },
      async complete(context) {
        const { client, input } = context;
        await completeJob(client, input.jobId, () => verifyResult(context));
      },
    },
  };
}
