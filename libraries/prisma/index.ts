import { getCloudflareContext } from '@opennextjs/cloudflare';
import { PrismaD1 } from '@prisma/adapter-d1';
import { PrismaClient } from '@/database/resources/client';
import { cache } from 'react';

function createPrismaClient() {
  const { env } = getCloudflareContext();
  const adapter = new PrismaD1(env.DB);

  return new PrismaClient({ adapter });
}

/** Returns one D1-backed Prisma client for the current React server request. */
export const getPrisma = cache(createPrismaClient);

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
