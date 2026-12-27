import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '@/database/resources/client';
import { createPrismaClient } from '@/libraries/prisma';
import {
  databaseUrl,
  dropDatabase,
  TEMPLATE_DATABASE,
  withAdminClient,
} from '@/tests/integration/database';

type PrismaGlobal = typeof globalThis & { __postdonatePrisma?: PrismaClient };

async function resetGlobalPrisma() {
  const global = globalThis as PrismaGlobal;
  const existing = global.__postdonatePrisma;
  global.__postdonatePrisma = undefined;
  await existing?.$disconnect();
}

/**
 * Gives a test file its own database cloned from the migrated template.
 * Application code and workflow steps use it too.
 */
export async function startDatabaseFixture() {
  const name = `postdonate_test_${randomUUID().replaceAll('-', '')}`;
  await withAdminClient((admin) =>
    admin.query(`CREATE DATABASE "${name}" TEMPLATE "${TEMPLATE_DATABASE}"`),
  );
  const url = databaseUrl(name);
  await resetGlobalPrisma();
  process.env.DATABASE_URL = url;

  const client = createPrismaClient(url);

  async function dispose() {
    await Promise.allSettled([client.$disconnect(), resetGlobalPrisma()]);
    await withAdminClient((admin) => dropDatabase(admin, name));
  }

  return { client, dispose };
}
