import type { PrismaClient } from '@/database/resources/client';
import { createDonation } from '@/services/collection/donation';

/** Makes a donation the way checkout does. */
export async function makeDonation(
  client: PrismaClient,
  input: Parameters<typeof createDonation>[0],
) {
  return await createDonation(input, client);
}
