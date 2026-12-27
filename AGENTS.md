# Repository

This is `digibiome/postdemonate`, the Postdonate demo at
[demo.postdonate.com](https://demo.postdonate.com). The main site is a separate
repository, `digibiome/postdonate`.

Older notes may call this repository `digibiome/demo`, Postdonate Play, or the
`refactor` branch of `donaidsystem/demo`. `donaidsystem/demo` itself is a
separate legacy demo. Do not merge it, compare against it, or build on it unless
explicitly asked.

Work on a `claude/<short-topic>` branch from an up-to-date `main`. Read
[CONTRIBUTING.md](CONTRIBUTING.md) for the checks to run and
[docs/architecture.md](docs/architecture.md) for which folder may import from
which.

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
  `openssl rand -hex 32`). The VAPID keys can stay empty unless
  you are working on browser notifications.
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

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
