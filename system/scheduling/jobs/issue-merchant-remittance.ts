import { z } from 'zod';
import { AcknowledgementStatus, ScheduledJobType } from '@/database/resources/enums';
import type { PrismaClient } from '@/database/resources/client';
import { inTransaction, type Database } from '@/libraries/prisma';
import { fillAcknowledgement } from '@/services/collection/generation';
import {
  ensureOpenRemittance,
  issueMerchantRemittance,
  prepareMerchantRemittanceIssuance,
  verifyMerchantRemittanceIssuance,
} from '@/services/collection/remittance';
import type { RemittanceIssuancePlanData } from '@/services/collection/types';
import { defineJob, type JobInput } from '@/system/scheduling/jobs/shared/definition';
import { setJobResult } from '@/repositories/scheduled-job';

const NOTHING_OWED = 'zero-work';

const planSchema = z.object({
  version: z.literal(1),
  type: z.literal('issue-merchant-remittance'),
  sourceRemittanceTags: z.array(z.string()),
  // Jobs prepared before the plan described the whole issuance recorded only the sources.
  merchantId: z.int().optional(),
  scheduledJobId: z.string().optional(),
  issuedAt: z.string().optional(),
  supersedingRemittance: z.object({ tag: z.string(), dueBy: z.string() }).optional(),
});

async function completePlan(
  client: Database,
  plan: z.infer<typeof planSchema>,
  { merchantId, scheduledAt, jobId }: JobInput<string, 'merchantId'>,
): Promise<RemittanceIssuancePlanData> {
  const { supersedingRemittance, issuedAt, sourceRemittanceTags } = plan;
  if (supersedingRemittance === undefined || issuedAt === undefined) {
    return await prepareMerchantRemittanceIssuance(client, {
      merchantId,
      timestamp: new Date(scheduledAt),
      scheduledJobId: jobId,
      sourceRemittanceTags,
    });
  }
  if (plan.merchantId !== merchantId || plan.scheduledJobId !== jobId || issuedAt !== scheduledAt) {
    throw new Error(`Remittance issuance plan of ${jobId} belongs to another job`);
  }
  return {
    merchantId,
    scheduledJobId: jobId,
    issuedAt,
    sourceRemittanceTags,
    supersedingRemittance,
  };
}

/**
 * Issues what the merchant owes and stores the result in one transaction. The job's row is
 * locked meanwhile, so a second attempt waits and then finds the result of the first.
 */
async function issueOnce(client: PrismaClient, jobId: string, plan: RemittanceIssuancePlanData) {
  return await inTransaction(client, async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM "ScheduledJobRun" WHERE "id" = ${jobId} FOR UPDATE`;
    const { resultKey } = await tx.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
    if (resultKey !== null) return resultKey;
    const remittance = await issueMerchantRemittance(tx, plan);
    const issued = remittance?.tag ?? NOTHING_OWED;
    await setJobResult(tx, jobId, issued);
    return issued;
  });
}

/** Closes what a merchant collected and asks for the payment. */
export const issueMerchantRemittanceJob = defineJob({
  type: 'issue-merchant-remittance',
  recordType: ScheduledJobType.REMITTANCE_ISSUANCE,
  code: 'rem',
  title: 'Issue the remittance advice',
  target: 'merchantId',
  schedule: {
    owner: 'merchant',
    frequency: (merchant) => merchant.remittanceAdviceFrequency,
    tasks: ({ id, tag }) => [{ id, key: `remittance-${tag}` }],
  },
  dispatchOrder: 'first',
  plan: planSchema,
  prepare: async (client, { merchantId, scheduledAt, jobId }) =>
    await prepareMerchantRemittanceIssuance(client, {
      merchantId,
      timestamp: new Date(scheduledAt),
      scheduledJobId: jobId,
    }),
  async run({ client, job, input, plan }) {
    if (job.resultKey !== null) return job.resultKey; // An earlier attempt has issued it.
    const { merchantId } = input;
    const now = new Date(input.scheduledAt);
    // Issuing ends the current periods early, so they get their last donations now.
    const openAcknowledgements = await client.acknowledgement.findMany({
      where: { partnership: { merchantId }, status: AcknowledgementStatus.OPEN },
      select: { tag: true },
    });
    for (const { tag } of openAcknowledgements) {
      await fillAcknowledgement({ client, tag, trigger: 'remittance', now });
    }
    // Its own transaction, so that new donations see at once which period is open.
    await ensureOpenRemittance(client, { merchantId, scheduled: true, timestamp: now });
    return await issueOnce(client, input.jobId, await completePlan(client, plan, input));
  },
  async verify({ client, input, plan }, resultKey) {
    return await verifyMerchantRemittanceIssuance(
      client,
      await completePlan(client, plan, input),
      resultKey === NOTHING_OWED ? null : resultKey,
    );
  },
});
