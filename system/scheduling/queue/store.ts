import type { Database } from '@/libraries/prisma';
import {
  getScheduledJobType,
  serializeScheduledJobInput,
  type ScheduledTask,
} from '@/system/scheduling/queue/tasks';

/** Adds due jobs to the queue. One that is there already stays as it is. */
export async function discoverScheduledJobs(client: Database, tasks: ScheduledTask[]) {
  for (const task of tasks) {
    const inputJson = serializeScheduledJobInput(task);
    let job;
    try {
      job = await client.scheduledJobRun.create({
        data: {
          id: task.jobId,
          type: getScheduledJobType(task),
          entityKey: task.entityKey,
          scheduledAt: new Date(task.scheduledAt),
          inputJson,
        },
      });
    } catch (error) {
      // The deterministic primary key arbitrates concurrent discovery. A
      // matching readback means another dispatcher won safely.
      job = await client.scheduledJobRun.findUnique({ where: { id: task.jobId } });
      if (job === null) throw error;
    }
    if (
      job.inputJson !== inputJson ||
      job.type !== getScheduledJobType(task) ||
      job.entityKey !== task.entityKey ||
      job.scheduledAt.toISOString() !== task.scheduledAt
    ) {
      throw new Error(`Scheduled job identity collision for ${task.jobId}`);
    }
  }
}
