import { resolveMerchantTrusteeAccount } from '@/domain/verification/banking';
import {
  countLedgerEntriesWithClient,
  getLedgerPageWithClient,
  getTrusteeAccountWithClient,
} from '@/services/ledger';
import { withOperatorClient } from '@/system/operator/client';
import type { OperatorBindings } from '@/system/operator/types';

export async function operatorLedgerAccount(env: OperatorBindings) {
  return await withOperatorClient(env, async (client) => getTrusteeAccountWithClient(client));
}

export async function operatorLedgerCount(env: OperatorBindings, bankAccountId: number) {
  return await withOperatorClient(env, async (client) =>
    countLedgerEntriesWithClient(client, bankAccountId),
  );
}

export async function operatorLedgerPage(
  env: OperatorBindings,
  bankAccountId: number,
  page: number,
  pageSize?: number,
) {
  return await withOperatorClient(env, async (client) =>
    getLedgerPageWithClient(client, bankAccountId, page, pageSize),
  );
}

export async function operatorResolveMerchantAccount(env: OperatorBindings, merchantId: number) {
  return await withOperatorClient(env, async (client) =>
    resolveMerchantTrusteeAccount(client, merchantId),
  );
}
