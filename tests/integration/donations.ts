import type { PrismaClient } from '@/database/resources/client';
import { createDonationWithClient } from '@/services/collection/donation';

/** Makes a donation the way checkout does, and fails the test if it is refused. */
export async function makeDonation(
  client: PrismaClient,
  input: Parameters<typeof createDonationWithClient>[1],
) {
  const result = await createDonationWithClient(client, input);
  if (!result.ok) throw new Error(result.message);
  return result.data;
}
