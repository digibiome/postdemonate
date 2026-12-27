import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/database/resources/client';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { requireSetting } from '@/system/settings';

/** A transaction: everything written through it is saved together, or not at all. */
export type Transaction = TransactionClient & {
  /** Only the plain client has it, so TypeScript refuses one where a transaction is needed. */
  $connect?: never;
};

/** Anything that can run queries. Code that takes it must be safe without a transaction. */
export type Database = PrismaClient | Transaction;

type PrismaGlobal = typeof globalThis & { __postdonatePrisma?: PrismaClient };

/**
 * Neon's addresses ask for `sslmode=require`. The driver checks the server's certificate in full for
 * it today, but its next major version will not, and it warns about that in every new process. This
 * asks for the full check by name.
 */
export function withCheckedCertificate(connectionString: string) {
  return connectionString.replace(
    /([?&]sslmode=)(?:prefer|require|verify-ca)(?=&|$)/,
    '$1verify-full',
  );
}

/** Creates a Prisma client with its own connection pool. Callers own `$disconnect()`. */
export function createPrismaClient(connectionString: string = requireSetting('DATABASE_URL')) {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: withCheckedCertificate(connectionString) }),
  });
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
 * Runs `work` in a transaction, so that the row locks it takes hold until it is done. Keep it
 * short: it occupies a connection, and others may wait for its locks.
 */
export async function inTransaction<T>(
  client: PrismaClient,
  work: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return await client.$transaction(work, { maxWait: 10_000, timeout: 20_000 });
}

/** Retains the `prisma.model` API while connecting lazily on first use. */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property: keyof PrismaClient) {
    const client = getPrisma();
    const value = client[property];

    return typeof value === 'function' ? value.bind(client) : value;
  },
});
