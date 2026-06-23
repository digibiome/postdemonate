import { readFile, readdir } from 'node:fs/promises';
import { unstable_splitSqlQuery, unstable_startWorker } from 'wrangler';

type WorkerHandle = Awaited<ReturnType<typeof unstable_startWorker>>;
export type RpcResponse<T> = { ok: true; result: T } | { ok: false; error: string };

export async function startWorkerFixture() {
  const worker: WorkerHandle = await unstable_startWorker({
    config: 'wrangler.test.jsonc',
    dev: { persist: false, logLevel: 'error', inspector: false },
  });
  await worker.ready;

  async function rpc<T>(input: object, allowFailure = false) {
    const response = await worker.fetch('http://worker-fixture.test/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
    const body = (await response.json()) as RpcResponse<T>;
    if (!body.ok && !allowFailure) throw new Error(body.error);
    return { response, body };
  }

  async function sql<T extends Record<string, unknown>>(query: string, params: unknown[] = []) {
    const { body } = await rpc<{ results: T[] }>({ action: 'sql', query, params });
    if (!body.ok) throw new Error(body.error);
    return body.result.results;
  }

  async function run(query: string, params: unknown[] = []) {
    await rpc({ action: 'sql', mode: 'run', query, params });
  }

  const migrationNames = (await readdir('database/migrations'))
    .filter((name) => name.endsWith('.sql'))
    .sort();
  const migrations = await Promise.all(
    migrationNames.map(async (name) => ({
      name,
      queries: unstable_splitSqlQuery(await readFile(`database/migrations/${name}`, 'utf8')),
    })),
  );
  await rpc({ action: 'migrate', migrations });

  return { worker, rpc, sql, run };
}
