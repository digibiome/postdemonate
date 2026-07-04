import { operatorCreateDonation, operatorResolveDemo } from '@/system/operator/donation';
import {
  operatorLedgerAccount,
  operatorLedgerCount,
  operatorLedgerPage,
  operatorResolveMerchantAccount,
} from '@/system/operator/ledger';
import {
  operatorComplete,
  operatorDiscover,
  operatorExecute,
  operatorPipeline,
  operatorPrepare,
  operatorReconciliation,
  operatorRecoverableForDispatch,
  operatorRecordFailure,
  operatorSelectDue,
  operatorSelectNext,
} from '@/system/operator/scheduling';
import {
  operatorSchedulerEnsure,
  operatorSchedulerInspect,
  operatorSchedulerReschedule,
  operatorWorkflowCreate,
  operatorWorkflowStatus,
} from '@/system/operator/scheduler';
import {
  operatorActivationStagePhone,
  operatorNotifiableCounts,
  operatorReconciliationRead,
  operatorTrackerProfileEnsure,
  operatorTrackingCreate,
  operatorTrackingDelete,
  operatorTrackingFollow,
  operatorTrackingList,
  operatorTrackingRead,
  operatorTrackingUnfollow,
  operatorTrackingUpdate,
} from '@/system/operator/tracking';
import type { OperatorBindings, OperatorRequest } from '@/system/operator/types';

export type { OperatorBindings, OperatorRequest } from '@/system/operator/types';
export { withOperatorClient } from '@/system/operator/client';

export async function runOperatorRequest(env: OperatorBindings, input: OperatorRequest) {
  switch (input.action) {
    case 'discover':
      return await operatorDiscover(env, input);
    case 'prepare':
      return await operatorPrepare(env, input.jobId);
    case 'recordFailure':
      return await operatorRecordFailure(env, input.jobId, input.repeat, input.message);
    case 'execute':
      return await operatorExecute(env, input.jobId, input.repeat, input.concurrent);
    case 'complete':
      return await operatorComplete(env, input.jobId, input.repeat);
    case 'workflowCreate':
      return await operatorWorkflowCreate(env, input.jobId);
    case 'workflowStatus':
      return await operatorWorkflowStatus(env, input.jobId);
    case 'schedulerEnsure':
      return await operatorSchedulerEnsure(env, input.referenceTime);
    case 'schedulerReschedule':
      return await operatorSchedulerReschedule(env, input.referenceTime);
    case 'schedulerInspect':
      return await operatorSchedulerInspect(env);
    case 'recoverableForDispatch':
      return await operatorRecoverableForDispatch(env);
    case 'resolveDemo':
      return await operatorResolveDemo(env, input.key);
    case 'createDonation':
      return await operatorCreateDonation(env, input.data);
    case 'trackingCreate':
      return await operatorTrackingCreate(env, input);
    case 'trackingUpdate':
      return await operatorTrackingUpdate(env, input.ids, input.status);
    case 'trackingDelete':
      return await operatorTrackingDelete(env, input.userId, input.donationTag);
    case 'trackingFollow':
      return await operatorTrackingFollow(env, input.userId, input.donationTag, input.timezone);
    case 'trackingUnfollow':
      return await operatorTrackingUnfollow(env, input.userId, input.donationTag);
    case 'trackingRead':
      return await operatorTrackingRead(env, input.userId, input.donationTag);
    case 'trackingList':
      return await operatorTrackingList(env, input.userId);
    case 'trackerProfileEnsure':
      return await operatorTrackerProfileEnsure(env, input.userId);
    case 'notifiableCounts':
      return await operatorNotifiableCounts(env);
    case 'activationStagePhone':
      return await operatorActivationStagePhone(env, input);
    case 'reconciliationRead':
      return await operatorReconciliationRead(env, input.tag);
    case 'ledgerAccount':
      return await operatorLedgerAccount(env);
    case 'ledgerCount':
      return await operatorLedgerCount(env, input.bankAccountId);
    case 'ledgerPage':
      return await operatorLedgerPage(env, input.bankAccountId, input.page, input.pageSize);
    case 'resolveMerchantAccount':
      return await operatorResolveMerchantAccount(env, input.merchantId);
    case 'selectDue':
      return await operatorSelectDue(env, input.scheduledAt);
    case 'selectNext':
      return await operatorSelectNext(env, input.from);
    case 'reconciliation':
      return await operatorReconciliation(env, input.jobId, input.phase, input.repeat);
    case 'pipeline':
      return await operatorPipeline(env, input.jobId, input.phase, input.repeat);
  }
}
