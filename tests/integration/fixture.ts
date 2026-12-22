import { randomUUID } from 'node:crypto';
import { Pool, types } from 'pg';
import type { PrismaClient } from '@/database/resources/client';
import { createPrismaClient } from '@/libraries/prisma';
import { runOperatorRequest, type OperatorRequest } from '@/system/operator';
import {
  databaseUrl,
  dropDatabase,
  TEMPLATE_DATABASE,
  withAdminClient,
} from '@/tests/integration/database';

export type RpcResponse<T> = { ok: true; result: T } | { ok: false; error: string };

// Match the shapes tests compare against: counts as numbers, timestamps as ISO strings.
types.setTypeParser(types.builtins.INT8, (value) => Number(value));
types.setTypeParser(types.builtins.NUMERIC, (value) => Number(value));
types.setTypeParser(types.builtins.TIMESTAMP, (value) =>
  new Date(`${value.replace(' ', 'T')}Z`).toISOString(),
);

/**
 * Lets tests keep compact SQL: `?` placeholders become `$n`, and mixed-case
 * identifiers (Prisma's table and column names) are quoted for Postgres.
 */
export function toPostgresSql(query: string) {
  let output = '';
  let parameter = 0;
  for (let index = 0; index < query.length; ) {
    const char = query[index];
    if (char === "'" || char === '"') {
      let end = index + 1;
      while (end < query.length) {
        if (query[end] === char && query[end + 1] === char) end += 2;
        else if (query[end] === char) break;
        else end += 1;
      }
      output += query.slice(index, end + 1);
      index = end + 1;
    } else if (char === '?') {
      parameter += 1;
      output += `$${parameter}`;
      index += 1;
    } else if (/[A-Za-z_]/.test(char)) {
      const [word] = /^[A-Za-z_][A-Za-z0-9_]*/.exec(query.slice(index))!;
      output += /[a-z]/.test(word) && /[A-Z]/.test(word) ? `"${word}"` : word;
      index += word.length;
    } else {
      output += char;
      index += 1;
    }
  }
  return output;
}

type PrismaGlobal = typeof globalThis & { __postdonatePrisma?: PrismaClient };

async function resetGlobalPrisma() {
  const global = globalThis as PrismaGlobal;
  const existing = global.__postdonatePrisma;
  global.__postdonatePrisma = undefined;
  await existing?.$disconnect();
}

/**
 * Gives a test file its own database cloned from the migrated template.
 * Application code, workflow steps, and operator requests all use it.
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
  const pool = new Pool({ connectionString: url, max: 2 });

  async function rpc<T>(input: OperatorRequest | object, allowFailure = false) {
    let body: RpcResponse<T>;
    try {
      const result = await runOperatorRequest({ client }, input as OperatorRequest);
      // Round-trip through JSON so results match what an HTTP boundary returns.
      body = { ok: true, result: JSON.parse(JSON.stringify(result ?? null)) as T };
    } catch (error) {
      body = { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
    if (!body.ok && !allowFailure) throw new Error(body.error);
    return { response: { status: body.ok ? 200 : 500 }, body };
  }

  async function sql<T extends Record<string, unknown>>(query: string, params: unknown[] = []) {
    const result = await pool.query(toPostgresSql(query), params);
    return result.rows as T[];
  }

  async function run(query: string, params: unknown[] = []) {
    await pool.query(toPostgresSql(query), params);
  }

  async function dispose() {
    await Promise.allSettled([client.$disconnect(), pool.end(), resetGlobalPrisma()]);
    await withAdminClient((admin) => dropDatabase(admin, name));
  }

  return { client, rpc, sql, run, dispose };
}
