import type { PrismaClient } from '@/database/resources/client';
import type { Currency, TrackingStatus } from '@/database/resources/enums';
import type { ScheduledTaskInput } from '@/system/scheduling/types';


/** Test and operator entry points run against an explicit Prisma client. */
export type OperatorBindings = { client: PrismaClient };

export type OperatorRequest =
  | {
      action: 'discover';
      input: ScheduledTaskInput;
      scheduledAt: string;
      key: string;
      repeat?: number;
      concurrent?: boolean;
    }
  | { action: 'prepare'; jobId: string }
  | { action: 'recordFailure'; jobId: string; repeat?: number; message?: string }
  | { action: 'execute'; jobId: string; repeat?: number; concurrent?: boolean }
  | { action: 'complete'; jobId: string; repeat?: number }
  | { action: 'workflowCreate'; jobId: string }
  | { action: 'workflowStatus'; runId: string }
  | { action: 'schedulerEnsure'; referenceTime: number }
  | { action: 'schedulerInspect' }
  | { action: 'recoverableForDispatch' }
  | { action: 'resolveDemo'; key: string }
  | {
      action: 'createDonation';
      data: {
        partnershipId: number;
        pointId: number;
        currency?: Currency;
        amount: number;
        timezone?: string;
        timestamp?: string;
      };
    }
  | {
      action: 'trackingCreate';
      userId: string;
      donationTag: string;
      status: TrackingStatus;
      timezone: string;
    }
  | { action: 'trackingUpdate'; ids: number[]; status: TrackingStatus }
  | { action: 'trackingDelete'; userId: string; donationTag: string }
  | { action: 'trackingFollow'; userId: string; donationTag: string; timezone: string }
  | { action: 'trackingUnfollow'; userId: string; donationTag: string }
  | { action: 'trackingRead'; userId: string; donationTag: string }
  | { action: 'trackingList'; userId: string }
  | { action: 'trackerProfileEnsure'; userId: string }
  | { action: 'notifiableCounts' }
  | {
      action: 'activationStagePhone';
      userId: string;
      callingCode: string;
      phone: string;
    }
  | { action: 'reconciliationRead'; tag: string }
  | { action: 'ledgerAccount' }
  | { action: 'ledgerCount'; bankAccountId: number }
  | { action: 'ledgerPage'; bankAccountId: number; page: number; pageSize?: number }
  | { action: 'resolveMerchantAccount'; merchantId: number }
  | { action: 'selectDue'; scheduledAt: string }
  | { action: 'selectNext'; from: string }
  | {
      action: 'reconciliation';
      jobId: string;
      phase: 'header' | 'credits' | 'debits' | 'advices' | 'complete';
      repeat?: number;
    }
  | {
      action: 'pipeline';
      jobId: string;
      phase:
        | 'header'
        | 'credits'
        | 'debits'
        | 'advices'
        | 'complete'
        | 'preliminary-finalize'
        | 'mark-overdue'
        | 'complete-pipeline';
      repeat?: number;
    };
