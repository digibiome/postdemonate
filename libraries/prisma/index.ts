import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/database/resources/client';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { requireSetting } from '@/system/settings';

type PrismaGlobal = typeof globalThis & { __postdonatePrisma?: PrismaClient };

/** Creates a Prisma client with its own connection pool. Callers own `$disconnect()`. */
export function createPrismaClient(connectionString: string = requireSetting('DATABASE_URL')) {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

/**
 * Returns the process-wide Prisma client. One pool per process is reused across
 * requests, workflow steps, and Next.js hot reloads.
 */
export function getPrisma() {
  const global = globalThis as PrismaGlobal;
  global.__postdonatePrisma ??= createPrismaClient();
  return global.__postdonatePrisma;
}

/**
 * Runs `work` in a transaction, so that the row locks it takes hold until it is done. Inside a
 * transaction, Prisma nests it as a savepoint, although `TransactionClient` hides the method.
 */
export async function inTransaction<T>(
  client: TransactionClient,
  work: (tx: TransactionClient) => Promise<T>,
): Promise<T> {
  return await (client as PrismaClient).$transaction(work, { maxWait: 10_000, timeout: 20_000 });
}

/** Retains the `prisma.model` API while connecting lazily on first use. */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property: keyof PrismaClient) {
    const client = getPrisma();
    const value = client[property];

    return typeof value === 'function' ? value.bind(client) : value;
  },
});
