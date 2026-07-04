# Deployment

Cloudflare Workers, Workflows, Durable Objects, D1, static assets, and the hourly Cron Trigger are configured in `wrangler.jsonc`.

Treat checked-in database identifiers as environment-specific. Verify the active Cloudflare account, target Worker, and D1 database before applying remote migrations or deploying.

## Provision and Deploy

```bash
pnpm wrangler login

# Only when provisioning a new environment:
pnpm wrangler d1 create donaid-demo

# Set the intended database IDs in wrangler.jsonc before continuing.
pnpm run db:migrate:remote
pnpm deploy
```

Remote migrations and deployment are explicit production actions. CI intentionally performs only a deployment dry run.

## Release Verification

A successful build or upload is not sufficient release proof. Verify:

1. local validation and tests;
2. `pnpm exec wrangler deploy --dry-run`;
3. remote D1 migration state;
4. the live Next.js application over HTTP;
5. `wrangler deployments list`;
6. `wrangler workflows list`; and
7. a real scheduled-job execution with `wrangler workflows instances describe` and its corresponding D1 record.

## Operational Requirements

- Monitor Durable Object alarm failures, scheduled-job failure counts, and Workflow execution history.
- Store Better Auth and WhatsApp credentials as managed secrets.
- Prevent simulation jobs from running in production unless they are explicitly enabled.
- Keep structured logs and monitoring around scheduled financial workflows.
- Monitor the compressed Worker size against the active plan limit using Wrangler output or CI rather than a copied documentation value.
- Expand browser end-to-end coverage for donor-facing journeys.

The Base UI dependency is patched through `pnpm-workspace.yaml` to remove a redundant dialog-state property that otherwise causes a duplicate-key bundle warning.
