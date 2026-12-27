import type { PrismaClient } from '@/database/resources/client';

/**
 * Stops `work` where it would write to a table, as a crash there would, and expects it to fail.
 * `when` is a condition on the new row, such as `NEW."status" = 'ISSUED'`.
 */
export async function interruptAt(
  client: PrismaClient,
  { table, on, when = 'true' }: { table: string; on: 'INSERT' | 'UPDATE'; when?: string },
  work: () => Promise<unknown>,
) {
  await client.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION test_interrupt() RETURNS trigger LANGUAGE plpgsql
    AS $$ BEGIN RAISE EXCEPTION 'interrupted by the test'; END $$`);
  await client.$executeRawUnsafe(`
    CREATE TRIGGER test_interrupt BEFORE ${on} ON "${table}" FOR EACH ROW
    WHEN (${when}) EXECUTE FUNCTION test_interrupt()`);
  try {
    return await work();
  } finally {
    await client.$executeRawUnsafe(`DROP TRIGGER test_interrupt ON "${table}"`);
  }
}
