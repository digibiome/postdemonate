import type { PrismaClient } from '@/database/resources/client';
import { createDonation } from '@/services/collection/donation';

/** Makes a donation the way checkout does, and fails the test if it is refused. */
export async function makeDonation(
  client: PrismaClient,
  input: Parameters<typeof createDonation>[0],
) {
  const result = await createDonation(input, client);
  if (!result.ok) throw new Error(result.message);
  return result.data;
}
