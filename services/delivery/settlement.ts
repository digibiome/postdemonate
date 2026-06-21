import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import type { ServiceTagging } from '@/repositories/types';

// TODO: Restore charity settlement issuance after the charity verification flow is migrated.
export async function issueCharitySettlements(
  _tx: TransactionClient,
  _tagging: ServiceTagging = {},
): Promise<never> {
  throw new Error('TODO: migrate charity settlement issuance');
}
