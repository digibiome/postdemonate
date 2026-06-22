import { getCloudflareContext } from '@opennextjs/cloudflare';
import { PrismaD1 } from '@prisma/adapter-d1';
import { PrismaClient } from '@/database/resources/client';
import { cache } from 'react';

const D1_TRANSACTION_WARNING = 'Cloudflare D1 does not support transactions yet.';

type PrismaClientOptions = {
  acknowledgeNonAtomicWrites?: boolean;
};

function acknowledgeNonAtomicD1Writes(adapter: PrismaD1) {
  const connect = adapter.connect.bind(adapter);

  adapter.connect = async () => {
    const connection = await connect();
    const startTransaction = connection.startTransaction.bind(connection);

    connection.startTransaction = (...args) => {
      const info = console.info;
      console.info = (message?: unknown, ...details: unknown[]) => {
        if (typeof message === 'string' && message.includes(D1_TRANSACTION_WARNING)) return;
        info.call(console, message, ...details);
      };
      try {
        // Prisma emits the D1 warning synchronously before returning its
        // non-atomic transaction facade, so restore logging immediately.
        return startTransaction(...args);
      } finally {
        console.info = info;
      }
    };

    return connection;
  };
}

export function createPrismaClient(
  database: D1Database,
  { acknowledgeNonAtomicWrites = false }: PrismaClientOptions = {},
) {
  const adapter = new PrismaD1(database);
  if (acknowledgeNonAtomicWrites) acknowledgeNonAtomicD1Writes(adapter);

  return new PrismaClient({ adapter });
}

function createRequestPrismaClient() {
  const { env } = getCloudflareContext();

  return createPrismaClient(env.DB);
}

/** Returns one D1-backed Prisma client for the current React server request. */
export const getPrisma = cache(createRequestPrismaClient);

/**
 * Retains the existing `prisma.model` API while resolving the D1 binding lazily.
 * Lazy resolution is required because Cloudflare bindings only exist inside a request context.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property: keyof PrismaClient) {
    const client = getPrisma();
    const value = client[property];

    return typeof value === 'function' ? value.bind(client) : value;
  },
});
