import { ScheduledJobType } from '@/database/resources/enums';

type ScheduledTaskBase = {
  key: string;
  jobId: string;
  entityKey: string;
  scheduledAt: string;
};

export type ScheduledTask = ScheduledTaskBase &
  (
    | { type: 'rotate-acknowledgement'; partnershipId: number }
    | { type: 'issue-merchant-remittance'; merchantId: number }
    | { type: 'simulate-merchant-remittance'; merchantId: number }
    | { type: 'reconcile-trustee'; bankAccountId: number }
    | { type: 'issue-trustee-settlements'; bankAccountId: number }
    | { type: 'simulate-trustee-settlement'; bankAccountId: number }
  );

export type ScheduledTaskInput =
  | { type: 'rotate-acknowledgement'; partnershipId: number }
  | { type: 'issue-merchant-remittance'; merchantId: number }
  | { type: 'simulate-merchant-remittance'; merchantId: number }
  | { type: 'reconcile-trustee'; bankAccountId: number }
  | { type: 'issue-trustee-settlements'; bankAccountId: number }
  | { type: 'simulate-trustee-settlement'; bankAccountId: number };

const jobTypeByTask = {
  'rotate-acknowledgement': ScheduledJobType.ACKNOWLEDGEMENT_ROTATION,
  'issue-merchant-remittance': ScheduledJobType.REMITTANCE_ISSUANCE,
  'simulate-merchant-remittance': ScheduledJobType.REMITTANCE_SIMULATION,
  'reconcile-trustee': ScheduledJobType.RECONCILIATION,
  'issue-trustee-settlements': ScheduledJobType.SETTLEMENT_ISSUANCE,
  'simulate-trustee-settlement': ScheduledJobType.SETTLEMENT_SIMULATION,
} as const;

const jobCodeByTask = {
  'rotate-acknowledgement': 'ack',
  'issue-merchant-remittance': 'rem',
  'simulate-merchant-remittance': 'inbound',
  'reconcile-trustee': 'rec',
  'issue-trustee-settlements': 'settlement',
  'simulate-trustee-settlement': 'outbound',
} as const;

export function getTaskEntityId(task: ScheduledTaskInput | ScheduledTask) {
  switch (task.type) {
    case 'rotate-acknowledgement':
      return task.partnershipId;
    case 'issue-merchant-remittance':
    case 'simulate-merchant-remittance':
      return task.merchantId;
    case 'reconcile-trustee':
    case 'issue-trustee-settlements':
    case 'simulate-trustee-settlement':
      return task.bankAccountId;
  }
}

export function getScheduledJobType(task: ScheduledTaskInput | ScheduledTask) {
  return jobTypeByTask[task.type];
}

export function formatUtcMinute(timestamp: Date) {
  return timestamp.toISOString().slice(0, 16).replaceAll('-', '').replace('T', '').replace(':', '');
}

export function createScheduledTask(
  input: ScheduledTaskInput,
  scheduledAt: Date,
  key: string,
): ScheduledTask {
  const entityId = getTaskEntityId(input);
  const utcMinute = new Date(Math.floor(scheduledAt.getTime() / 60_000) * 60_000);
  const type = input.type;
  return {
    ...input,
    key,
    jobId: `sj-v1-${jobCodeByTask[type]}-${entityId}-${formatUtcMinute(utcMinute)}`,
    entityKey: String(entityId),
    scheduledAt: utcMinute.toISOString(),
  } as ScheduledTask;
}

export type ScheduledJobInputV1 = ScheduledTask & { version: 1 };

export function serializeScheduledJobInput(task: ScheduledTask) {
  return JSON.stringify({ version: 1, ...task } satisfies ScheduledJobInputV1);
}

export function parseScheduledJobInput(inputJson: string): ScheduledJobInputV1 {
  const input = JSON.parse(inputJson) as Partial<ScheduledJobInputV1>;
  if (
    input.version !== 1 ||
    typeof input.type !== 'string' ||
    typeof input.jobId !== 'string' ||
    typeof input.entityKey !== 'string' ||
    typeof input.scheduledAt !== 'string' ||
    typeof input.key !== 'string'
  ) {
    throw new Error('Invalid persisted scheduled job input');
  }
  const scheduledAt = new Date(input.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) throw new Error('Invalid persisted scheduledAt');
  const entityId = getTaskEntityId(input as ScheduledTask);
  if (!Number.isInteger(entityId) || entityId <= 0 || input.entityKey !== String(entityId)) {
    throw new Error('Invalid persisted scheduled job entity');
  }
  const expected = createScheduledTask(input as ScheduledTaskInput, scheduledAt, input.key);
  if (expected.jobId !== input.jobId || expected.scheduledAt !== input.scheduledAt) {
    throw new Error('Persisted scheduled job identity does not match its input');
  }
  return input as ScheduledJobInputV1;
}
