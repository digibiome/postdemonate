import { execFileSync } from 'node:child_process';
import { Client } from 'pg';

export const TEMPLATE_DATABASE = 'postdonate_test_template';

/** The server-level URL the suite uses to create disposable databases. */
export function adminDatabaseUrl() {
  const url = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'Set TEST_DATABASE_URL or DATABASE_URL to a Postgres server for integration tests',
    );
  }
  return url;
}

export function databaseUrl(name: string, base = adminDatabaseUrl()) {
  const url = new URL(base);
  url.pathname = `/${name}`;
  return url.toString();
}

export async function withAdminClient<T>(operation: (client: Client) => Promise<T>) {
  const client = new Client({ connectionString: databaseUrl('postgres') });
  await client.connect();
  try {
    return await operation(client);
  } finally {
    await client.end();
  }
}

export async function dropDatabase(client: Client, name: string) {
  await client.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
}

/** Builds the migrated template once per run; each test file clones it. */
export async function createTemplateDatabase() {
  await withAdminClient(async (client) => {
    await dropDatabase(client, TEMPLATE_DATABASE);
    await client.query(`CREATE DATABASE "${TEMPLATE_DATABASE}"`);
  });
  const url = databaseUrl(TEMPLATE_DATABASE);
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: url },
    stdio: 'pipe',
  });
}
