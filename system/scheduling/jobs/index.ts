import type { z } from 'zod';
import type { JobDefinition, JobTarget } from '@/system/scheduling/jobs/shared/definition';
import { collectOverdueRemittances } from '@/system/scheduling/jobs/collect-overdue-remittances';
import { issueMerchantRemittanceJob } from '@/system/scheduling/jobs/issue-merchant-remittance';
import { issueTrusteeSettlements } from '@/system/scheduling/jobs/issue-trustee-settlements';
import { reconcileTrustee } from '@/system/scheduling/jobs/reconcile-trustee';
import { rotateAcknowledgement } from '@/system/scheduling/jobs/rotate-acknowledgement';
import { settleOverdueSettlements } from '@/system/scheduling/jobs/settle-overdue-settlements';
import { simulateMerchantRemittance } from '@/system/scheduling/jobs/simulate-merchant-remittance';
import { simulateTrusteeSettlement } from '@/system/scheduling/jobs/simulate-trustee-settlement';

/**
 * Every kind of scheduled job. To add one, write its file and add it here. Jobs that are due in
 * the same minute are stored in this order, and the staff controls list them in it.
 */
const definitions = [
  rotateAcknowledgement,
  issueMerchantRemittanceJob,
  simulateMerchantRemittance,
  collectOverdueRemittances,
  reconcileTrustee,
  issueTrusteeSettlements,
  simulateTrusteeSettlement,
  settleOverdueSettlements,
];
type Definition = (typeof definitions)[number];

export type { JobTarget };

export type JobType = Definition['type'];

/** Which job to run, and for whom. */
export type ScheduledTaskInput = {
  [Type in JobType]: { type: Type } & Record<Extract<Definition, { type: Type }>['target'], number>;
}[JobType];

export type ScheduledJobPlan = z.infer<Definition['plan']>;

/** A job whose type is only known when the code runs. `plan` checks what the steps receive. */
type AnyJobDefinition = Omit<JobDefinition<JobType, never>, 'target'> & { target: JobTarget };

export const JOB_DEFINITIONS = definitions as unknown as AnyJobDefinition[];

export function isJobType(type: unknown): type is JobType {
  return JOB_DEFINITIONS.some((definition) => definition.type === type);
}

export function jobDefinition(type: JobType) {
  const definition = JOB_DEFINITIONS.find((candidate) => candidate.type === type);
  if (definition === undefined) throw new Error(`Unknown scheduled job type ${type}`);
  return definition;
}

/** Whether a job reconciles an account, and so can move donations to another status. */
export function reconciles(type: JobType) {
  return 'reconciliation-header' in jobDefinition(type).steps;
}
