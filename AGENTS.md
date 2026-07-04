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
