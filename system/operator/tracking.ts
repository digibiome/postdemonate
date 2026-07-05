import type { TrackingStatus } from '@/database/resources/enums';
import {
  getDelayedRemittanceNotifiables,
  getPendingSettlementNotifiables,
  getRemittanceNotifiables,
  getSettlementNotifiables,
} from '@/repositories/notifiables';
import {
  createTrackingWithClient,
  deleteTrackingWithClient,
  updateTrackingStatusWithClient,
} from '@/repositories/tracking';
import { setActivationPhoneNumberWithClient } from '@/services/account/activation';
import { ensureTrackerProfileWithClient } from '@/services/account/tracker/profile';
import { readReconciliationReportWithClient } from '@/services/reporting/tracking';
import { getFollowingDonationsWithClient } from '@/services/tracking';
import { readTrackingDonationWithClient } from '@/services/tracking/donation';
import { followDonationWithClient, unfollowDonationWithClient } from '@/services/tracking/follow';
import { withOperatorClient } from '@/system/operator/client';
import type { OperatorBindings } from '@/system/operator/types';

export async function operatorTrackingCreate(
  env: OperatorBindings,
  input: {
    userId: string;
    donationTag: string;
    status: TrackingStatus;
    timezone: string;
  },
) {
  return await withOperatorClient(env, async (client) =>
    createTrackingWithClient(client, input),
  );
}

export async function operatorTrackingUpdate(
  env: OperatorBindings,
  ids: number[],
  status: TrackingStatus,
) {
  return await withOperatorClient(env, async (client) =>
    updateTrackingStatusWithClient(client, ids, status),
  );
}

export async function operatorTrackingDelete(
  env: OperatorBindings,
  userId: string,
  donationTag: string,
) {
  return await withOperatorClient(env, async (client) =>
    deleteTrackingWithClient(client, { userId, donationTag }),
  );
}

export async function operatorTrackingFollow(
  env: OperatorBindings,
  userId: string,
  donationTag: string,
  timezone: string,
) {
  return await withOperatorClient(env, async (client) =>
    followDonationWithClient(client, {
      userId,
      donationTag,
      timezone,
      notify: false,
    }),
  );
}

export async function operatorTrackingUnfollow(
  env: OperatorBindings,
  userId: string,
  donationTag: string,
) {
  return await withOperatorClient(env, async (client) =>
    unfollowDonationWithClient(client, { userId, donationTag }),
  );
}

export async function operatorTrackingRead(
  env: OperatorBindings,
  userId: string,
  donationTag: string,
) {
  return await withOperatorClient(env, async (client) =>
    readTrackingDonationWithClient(client, donationTag, userId),
  );
}

export async function operatorTrackingList(env: OperatorBindings, userId: string) {
  return await withOperatorClient(env, async (client) =>
    getFollowingDonationsWithClient(client, userId),
  );
}

export async function operatorTrackerProfileEnsure(env: OperatorBindings, userId: string) {
  return await withOperatorClient(env, async (client) =>
    ensureTrackerProfileWithClient(client, userId),
  );
}

export async function operatorNotifiableCounts(env: OperatorBindings) {
  return await withOperatorClient(env, async (client) => ({
    remittance: (await getRemittanceNotifiables(client)).length,
    delayed: (await getDelayedRemittanceNotifiables(client)).length,
    settlement: (await getSettlementNotifiables(client)).length,
    pending: (await getPendingSettlementNotifiables(client)).length,
  }));
}

export async function operatorActivationStagePhone(
  env: OperatorBindings,
  input: { userId: string; callingCode: string; phone: string },
) {
  return await withOperatorClient(env, async (client) =>
    setActivationPhoneNumberWithClient(client, input),
  );
}

export async function operatorReconciliationRead(env: OperatorBindings, tag: string) {
  return await withOperatorClient(env, async (client) =>
    readReconciliationReportWithClient(client, tag),
  );
}
