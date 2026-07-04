import type { Currency } from '@/database/resources/enums';
import { createDonationWithClient } from '@/services/collection/donation';
import { resolveDemoDonationTargetWithClient } from '@/services/demo';
import { withOperatorClient } from '@/system/operator/client';
import type { OperatorBindings } from '@/system/operator/types';

export async function operatorResolveDemo(env: OperatorBindings, key: string) {
  return await withOperatorClient(env, async (client) =>
    resolveDemoDonationTargetWithClient(client, key),
  );
}

export async function operatorCreateDonation(
  env: OperatorBindings,
  data: {
    partnershipId: number;
    pointId: number;
    currency?: Currency;
    amount: number;
    timezone?: string;
    timestamp?: string;
  },
) {
  return await withOperatorClient(env, async (client) =>
    createDonationWithClient(client, {
      ...data,
      timestamp: data.timestamp === undefined ? undefined : new Date(data.timestamp),
    }),
  );
}
