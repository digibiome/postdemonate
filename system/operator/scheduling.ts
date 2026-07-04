import {
  completeOverduePipelineJob,
  markOverdueRemittances,
  markOverdueSettlements,
  recordOverdueRun,
} from '@/services/banking/overdue';
import {
  executeReconciliationPhase,
  finalizePreliminaryReconciliation,
} from '@/services/banking/reconciliation/run';
import {
  completeScheduledJob,
  discoverScheduledJobs,
  executeNonReconciliationJob,
  filterRecoverableJobsForDispatch,
  loadRecoverableScheduledJobs,
  loadScheduledJob,
  parseScheduledJobPlan,
  prepareScheduledJob,
  recordScheduledJobFailure,
} from '@/system/scheduling/jobs';
import { selectDueScheduledTasks, selectNextScheduledAt } from '@/system/scheduling';
import { createScheduledTask, type ScheduledTaskInput } from '@/system/scheduling/types';
import { withOperatorClient } from '@/system/operator/client';
import type { OperatorBindings } from '@/system/operator/types';

export async function operatorDiscover(
  env: OperatorBindings,
  input: {
    input: ScheduledTaskInput;
    scheduledAt: string;
    key: string;
    repeat?: number;
    concurrent?: boolean;
  },
) {
  const task = createScheduledTask(input.input, new Date(input.scheduledAt), input.key);
  await withOperatorClient(env, async (client) => {
    const operations = Array.from(
      { length: input.repeat ?? 1 },
      () => () => discoverScheduledJobs(client, [task]),
    );
    if (input.concurrent) {
      await Promise.all(operations.map((operation) => operation()));
    } else {
      for (const operation of operations) await operation();
    }
  });
  return task;
}

export async function operatorPrepare(env: OperatorBindings, jobId: string) {
  return await withOperatorClient(env, async (client) => prepareScheduledJob(client, jobId));
}

export async function operatorRecordFailure(
  env: OperatorBindings,
  jobId: string,
  repeat?: number,
  message?: string,
) {
  return await withOperatorClient(env, async (client) => {
    for (let attempt = 0; attempt < (repeat ?? 1); attempt += 1) {
      await recordScheduledJobFailure(client, jobId, message ?? `test failure ${attempt + 1}`);
    }
    return await client.scheduledJobRun.findUniqueOrThrow({
      where: { id: jobId },
      select: { status: true, failureCount: true, lastError: true },
    });
  });
}

export async function operatorExecute(
  env: OperatorBindings,
  jobId: string,
  repeat?: number,
  concurrent?: boolean,
) {
  return await withOperatorClient(env, async (client) => {
    const operations = Array.from(
      { length: repeat ?? 1 },
      () => () => executeNonReconciliationJob(client, jobId),
    );
    if (concurrent) {
      const attempts = await Promise.allSettled(operations.map((operation) => operation()));
      if (
        attempts.some(({ status }) => status === 'rejected') &&
        attempts.every(({ status }) => status === 'rejected')
      ) {
        throw (attempts[0] as PromiseRejectedResult).reason;
      }
    } else {
      for (const operation of operations) await operation();
    }
    return { jobId };
  });
}

export async function operatorComplete(env: OperatorBindings, jobId: string, repeat?: number) {
  return await withOperatorClient(env, async (client) => {
    for (let attempt = 0; attempt < (repeat ?? 1); attempt += 1) {
      await completeScheduledJob(client, jobId);
    }
    return { jobId };
  });
}

export async function operatorRecoverableForDispatch(env: OperatorBindings) {
  return await withOperatorClient(env, async (client) => {
    const jobs = await loadRecoverableScheduledJobs(client, 100);
    return filterRecoverableJobsForDispatch(jobs).map(({ id, type, entityKey, status }) => ({
      id,
      type,
      entityKey,
      status,
    }));
  });
}

export async function operatorSelectDue(env: OperatorBindings, scheduledAt: string) {
  return await withOperatorClient(env, async (client) =>
    selectDueScheduledTasks(client, new Date(scheduledAt)),
  );
}

export async function operatorSelectNext(env: OperatorBindings, from: string) {
  return await withOperatorClient(env, async (client) =>
    selectNextScheduledAt(client, new Date(from)),
  );
}

export async function operatorReconciliation(
  env: OperatorBindings,
  jobId: string,
  phase: 'header' | 'credits' | 'debits' | 'advices' | 'complete',
  repeat?: number,
) {
  return await withOperatorClient(env, async (client) => {
    for (let attempt = 0; attempt < (repeat ?? 1); attempt += 1) {
      const { job } = await loadScheduledJob(client, jobId);
      if (job.planJson === null) throw new Error('Missing reconciliation plan');
      const persisted = parseScheduledJobPlan(job.planJson);
      if (persisted.type !== 'reconcile-trustee') throw new Error('Not a reconciliation job');
      await executeReconciliationPhase(
        client,
        persisted.reconciliation,
        phase,
        jobId,
        phase === 'header' ? job.planJson : undefined,
      );
    }
    return { jobId, phase };
  });
}

export async function operatorPipeline(
  env: OperatorBindings,
  jobId: string,
  phase:
    | 'header'
    | 'credits'
    | 'debits'
    | 'advices'
    | 'complete'
    | 'preliminary-finalize'
    | 'mark-overdue'
    | 'complete-pipeline',
  repeat?: number,
) {
  return await withOperatorClient(env, async (client) => {
    for (let attempt = 0; attempt < (repeat ?? 1); attempt += 1) {
      const { job } = await loadScheduledJob(client, jobId);
      if (job.planJson === null) throw new Error('Missing pipeline plan');
      const persisted = parseScheduledJobPlan(job.planJson);
      if (
        persisted.type !== 'reconcile-trustee' &&
        persisted.type !== 'collect-overdue-remittances' &&
        persisted.type !== 'settle-overdue-settlements'
      ) {
        throw new Error('Not a pipeline job');
      }
      const reconciliationPlan =
        persisted.type === 'reconcile-trustee'
          ? persisted.reconciliation
          : persisted.preliminaryReconciliation;
      switch (phase) {
        case 'header':
        case 'credits':
        case 'debits':
        case 'advices':
        case 'complete':
          await executeReconciliationPhase(
            client,
            reconciliationPlan,
            phase,
            jobId,
            phase === 'header' ? job.planJson : undefined,
          );
          break;
        case 'preliminary-finalize':
          if (persisted.type === 'reconcile-trustee') {
            throw new Error('Standalone reconciliation has no preliminary finalize phase');
          }
          await finalizePreliminaryReconciliation(client, reconciliationPlan, jobId);
          await recordOverdueRun(
            client,
            jobId,
            job.planJson,
            reconciliationPlan.reconciliation.tag,
            persisted.type === 'collect-overdue-remittances'
              ? persisted.overdueRemittanceTags.length
              : persisted.overdueSettlementTags.length,
          );
          break;
        case 'mark-overdue':
          if (persisted.type === 'collect-overdue-remittances') {
            await markOverdueRemittances(client, persisted, jobId);
          } else if (persisted.type === 'settle-overdue-settlements') {
            await markOverdueSettlements(client, persisted, jobId);
          } else {
            throw new Error('Standalone reconciliation has no overdue phase');
          }
          break;
        case 'complete-pipeline':
          if (persisted.type === 'reconcile-trustee') {
            throw new Error('Use reconciliation complete for standalone reconciliation');
          }
          await completeOverduePipelineJob(client, persisted, jobId);
          break;
      }
    }
    return { jobId, phase };
  });
}
