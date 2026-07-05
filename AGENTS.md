# Repository Lineage

This repository is the continuation of the former `refactor` branch from
`donaidsystem/demo`.

Prior Codex threads and memories that mention
`/Users/firasrazak/Projects/donaidsystem/demo` while working on the `refactor`
branch belong to this Play implementation. Apply that history to this repository
at `/Users/firasrazak/Projects/donaidsystem/play` on `main`.

The current `donaidsystem/demo` repository is the separate legacy live demo.
Do not merge or compare Play against Demo, or treat Demo as Play's implementation
base, unless explicitly requested.

## Database Migrations

Any plan that changes the Prisma schema must include all of the following before
handoff:

1. Add a new numbered migration and regenerate the committed Prisma client.
2. Run the migration against the persistent local D1 database with
   `pnpm run db:migrate:local`.
3. Verify the new table or column directly in local D1.

Passing Worker tests is not sufficient because those tests use disposable D1
databases. Do not tell the user that a schema change is ready for local testing
until the persistent local migration has been applied and verified. Apply remote
migrations only when the user explicitly requests deployment or remote database
changes.

## Cursor Cloud specific instructions

Setup commands and the full command reference live in `README.md` and
`docs/local-development.md`; prefer those over duplicating here. Non-obvious
notes for this environment:

- **pnpm must be 11.x (11.7.0), not the VM default 10.x.** The lockfile pins
  `patchedDependencies` in a format that pnpm 10 rejects with
  `ERR_PNPM_LOCKFILE_CONFIG_MISMATCH`. The startup update script activates
  pnpm 11.7.0 via corepack; if you open a fresh shell and `pnpm --version`
  reports 10.x, run `corepack prepare pnpm@11.7.0 --activate` before installing.
- **`.env` is required and git-ignored.** Copy `.env.example` to `.env` and set
  `BETTER_AUTH_SECRET` to a long random value (e.g. `openssl rand -hex 32`).
  WhatsApp credentials can stay empty for the donor/receipt/tracking/reports/
  ledger flows; they are only needed for real OTP delivery and notifications.
- **Local D1 is not refreshed by the update script.** Run
  `pnpm run db:migrate:local` once (and after any schema change) to build the
  persistent local database under `.wrangler/state`; the demo orgs/campaigns/
  journeys are seeded by SQL migrations, so nothing loads without it.
- **`pnpm dev` (port 3000) does not run the scheduler.** Durable Object alarms,
  the hourly cron watchdog, and Workflows do not fire under `pnpm dev`, so
  remittance/settlement/reconciliation/ledger progression will not advance.
  Use `pnpm dev:workers` or `pnpm preview` to exercise the async pipeline.
