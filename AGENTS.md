# Repository Lineage

This repository is the continuation of the former `refactor` branch from
`donaidsystem/demo`.

Prior Codex threads and memories that mention
`/Users/firasrazak/Projects/donaidsystem/demo` while working on the `refactor`
branch belong to this Play implementation. Apply that history to this repository
at `/Users/firasrazak/Projects/digibiome/demo` on `main`.

The current `donaidsystem/demo` repository is the separate legacy live demo.
Do not merge or compare Play against Demo, or treat Demo as Play's implementation
base, unless explicitly requested.

## Database Migrations

Any plan that changes the Prisma schema must include all of the following before
handoff:

1. Add a new numbered migration directory
   (`database/migrations/<number>_<name>/migration.sql`) and regenerate the
   committed Prisma client.
2. Run the migration against the persistent local Postgres database with
   `pnpm run db:migrate`.
3. Verify the new table or column directly in that database (`psql "$DATABASE_URL"`).

Passing integration tests is not sufficient because those tests use disposable
databases. Do not tell the user that a schema change is ready for local testing
until the persistent local migration has been applied and verified. Apply remote
(Neon) migrations only when the user explicitly requests deployment or remote
database changes; production Vercel deployments apply them during the build.

## Cursor Cloud specific instructions

Setup commands and the full command reference live in `README.md` and
`docs/local-development.md`; prefer those over duplicating here. Non-obvious
notes for this environment:

- **pnpm must be 11.x (11.7.0), not the VM default 10.x.** The lockfile pins
  `patchedDependencies` in a format that pnpm 10 rejects with
  `ERR_PNPM_LOCKFILE_CONFIG_MISMATCH`. `package.json#packageManager` pins
  11.7.0; if `pnpm --version` reports 10.x, run
  `corepack prepare pnpm@11.7.0 --activate` before installing.
- **`.env` is required and git-ignored.** Copy `.env.example` to `.env` and set
  `BETTER_AUTH_SECRET` and `CRON_SECRET` to long random values (e.g.
  `openssl rand -hex 32`). WhatsApp credentials can stay empty for the
  donor/receipt/tracking/reports/ledger flows; they are only needed for real OTP
  delivery and notifications.
- **A Postgres server is required.** `DATABASE_URL` defaults to a local
  `postdonate` role and database; the integration tests create and drop databases,
  so that role needs `CREATEDB`. Run `pnpm run db:migrate` once (and after any
  schema change); the demo orgs/campaigns/journeys are seeded by migrations, so
  nothing loads without it.
- **`pnpm dev` runs the scheduler.** Workflows execute in-process (state under
  `.workflow-data/`). A donation starts the scheduler chain; sleeps only advance
  while the dev server runs.
- **Prisma refuses `prisma migrate reset` when run by an agent.** To reset a
  local database you own, drop and recreate it, then run `pnpm run db:migrate`.
