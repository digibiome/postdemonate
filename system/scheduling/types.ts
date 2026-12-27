import { isJobType, jobDefinition, type ScheduledTaskInput } from '@/system/scheduling/jobs';

export type { ScheduledTaskInput } from '@/system/scheduling/jobs';

export type ScheduledTask = ScheduledTaskInput & {
  key: string;
  jobId: string;
  entityKey: string;
  scheduledAt: string;
};

export function getTaskEntityId(task: ScheduledTaskInput) {
  return (task as Record<string, unknown>)[jobDefinition(task.type).target] as number;
}

/** The task of a job type for one entity, such as a merchant. */
export function taskInputFor(type: ScheduledTaskInput['type'], entityId: number) {
  return { type, [jobDefinition(type).target]: entityId } as ScheduledTaskInput;
}

export function getScheduledJobType(task: ScheduledTaskInput) {
  return jobDefinition(task.type).recordType;
}

function formatUtcMinute(timestamp: Date) {
  return timestamp.toISOString().slice(0, 16).replaceAll('-', '').replace('T', '').replace(':', '');
}

export function createScheduledTask(
  input: ScheduledTaskInput,
  scheduledAt: Date,
  key: string,
): ScheduledTask {
  const entityId = getTaskEntityId(input);
  const utcMinute = new Date(Math.floor(scheduledAt.getTime() / 60_000) * 60_000);
  return {
    ...input,
    key,
    jobId: `sj-v1-${jobDefinition(input.type).code}-${entityId}-${formatUtcMinute(utcMinute)}`,
    entityKey: String(entityId),
    scheduledAt: utcMinute.toISOString(),
  } as ScheduledTask;
}

type ScheduledJobInputV1 = ScheduledTask & { version: 1 };

export function serializeScheduledJobInput(task: ScheduledTask) {
  return JSON.stringify({ version: 1, ...task } satisfies ScheduledJobInputV1);
}

export function parseScheduledJobInput(inputJson: string): ScheduledJobInputV1 {
  const input = JSON.parse(inputJson) as Partial<ScheduledJobInputV1>;
  if (
    input.version !== 1 ||
    !isJobType(input.type) ||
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
