import { runOperatorRequest, type OperatorRequest } from '@/system/operator';

type HarnessRequest =
  | OperatorRequest
  | { action: 'migrate'; migrations: Array<{ name: string; queries: string[] }> }
  | { action: 'sql'; query: string; params?: unknown[]; mode?: 'all' | 'run' };

async function runRequest(env: CloudflareEnv, input: HarnessRequest) {
  switch (input.action) {
    case 'migrate':
      for (const migration of input.migrations) {
        await env.DB.batch(migration.queries.map((query) => env.DB.prepare(query)));
      }
      return { migrations: input.migrations.length };
    case 'sql': {
      const statement = env.DB.prepare(input.query).bind(...(input.params ?? []));
      return input.mode === 'run' ? await statement.run() : await statement.all();
    }
    default:
      return await runOperatorRequest(env, input);
  }
}

export { DonationScheduler } from '@/system/scheduling/scheduler';
export { DonationJobWorkflow } from '@/system/scheduling/workflow';

export default {
  async fetch(request: Request, env: CloudflareEnv) {
    try {
      const result = await runRequest(env, (await request.json()) as HarnessRequest);
      return Response.json({ ok: true, result });
    } catch (error) {
      return Response.json(
        {
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        },
        { status: 500 },
      );
    }
  },
} satisfies ExportedHandler<CloudflareEnv>;
