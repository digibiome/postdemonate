# Local Development

## Environment

Copy the committed template and replace the Better Auth placeholder with a long local secret:

```bash
cp .env.example .env
```

The application URLs default to `http://localhost:3000`. WhatsApp values may remain empty for donation, receipt, tracking, reports, ledger, and most account UI work. Requesting an OTP or sending notifications requires valid provider credentials and an approved test number.

Environment files other than `.env.example` are ignored by Git. Never commit real credentials.

## Prepare Persistent Local D1

```bash
pnpm install
pnpm exec prisma validate
pnpm run db:generate
pnpm run db:migrate:local
```

Wrangler stores local D1, Durable Object, and Workflow state under `.wrangler/state`. No PostgreSQL server or system SQLite installation is required.

Inspect the applied migrations:

```bash
pnpm exec wrangler d1 execute donaid-demo --local \
  --command "SELECT name FROM d1_migrations ORDER BY id;"
```

Inspect a table or column after a schema change:

```bash
pnpm exec wrangler d1 execute donaid-demo --local \
  --command "PRAGMA table_info('TrackerProfile');"
```

When changing the Prisma schema:

1. add the next numbered SQL migration;
2. regenerate and commit `database/resources/`;
3. apply the migration with `pnpm run db:migrate:local`; and
4. verify the table or column directly in persistent local D1.

Worker tests use disposable databases and do not replace this persistent migration check.

## Runtime Modes

| Command            | Runtime                                    | Use it for                                                                    |
| ------------------ | ------------------------------------------ | ----------------------------------------------------------------------------- |
| `pnpm dev`         | Next.js development with local D1 bindings | Fast UI, route, server-action, and application development                    |
| `pnpm dev:workers` | Built Worker through `wrangler dev`        | Worker bindings, Cron invocation, alarms, and direct Workers debugging        |
| `pnpm preview`     | OpenNext Cloudflare preview                | Production-shaped local verification after building the Worker                |
| `pnpm start`       | Next.js production server                  | Next.js-only build smoke tests; not Worker scheduling or binding verification |

`pnpm dev` does not run the Durable Object alarm or hourly watchdog. Use a Worker runtime or the isolated Worker tests for scheduler behavior. See [Scheduling](scheduling.md).

## Complete Command Reference

| Command                      | Purpose                                                              |
| ---------------------------- | -------------------------------------------------------------------- |
| `pnpm dev`                   | Start Next.js development with local Cloudflare bindings             |
| `pnpm dev:workers`           | Build and start Wrangler with scheduled-event testing enabled        |
| `pnpm build`                 | Create the production Next.js build                                  |
| `pnpm start`                 | Start the previously built Next.js server                            |
| `pnpm preview`               | Build and run the OpenNext Worker locally                            |
| `pnpm deploy`                | Build and deploy through OpenNext                                    |
| `pnpm upload`                | Build and upload a Worker version without completing a normal deploy |
| `pnpm run cf-typegen`        | Regenerate Cloudflare binding types                                  |
| `pnpm run db:generate`       | Regenerate the committed Prisma client                               |
| `pnpm run db:migrate:local`  | Apply numbered migrations to persistent local D1                     |
| `pnpm run db:migrate:remote` | Apply numbered migrations to remote D1                               |
| `pnpm docs:check`            | Check Markdown formatting and repository-local links                 |
| `pnpm test`                  | Run the primary pure and Worker test suite                           |
| `pnpm run test:workers`      | Run the same Vitest suite directly                                   |
| `pnpm run test:e2e`          | Run the Chromium donor-journey browser test                          |
| `pnpm run test:e2e:ui`       | Open Playwright’s interactive runner                                 |
| `pnpm typecheck`             | Type-check the repository                                            |
| `pnpm lint`                  | Run ESLint, excluding generated Prisma output                        |
| `pnpm exec prisma validate`  | Validate the split Prisma schema                                     |

Remote migrations, upload, and deployment require Cloudflare authentication and verification of the intended account and D1 IDs.

## Reset Local State

Reset only when you intentionally want to delete all local D1, Durable Object, and Workflow data:

```bash
# Stop every local Next.js, Wrangler, and Playwright process first.
rm -rf .wrangler/state
pnpm run db:migrate:local
```

This does not affect remote D1. It removes all locally created donations, accounts, schedules, and workflow history.

## Troubleshooting

### Missing table or demo journeys

Run `pnpm run db:migrate:local`, then inspect `d1_migrations`. If migration history exists but the database is inconsistent and no local data must be preserved, perform the full local reset.

### Changes appear to use stale database data

Confirm all development processes use this repository and the same `.wrangler/state`. Stop duplicate processes before resetting state.

### Port 3000 is already in use

Stop the earlier Next.js or Playwright process. Do not silently continue on another port unless `.env` URLs and the test base URL are updated consistently.

### OTP or WhatsApp notification fails

Empty WhatsApp credentials are expected for ordinary local work. Configure both provider values only when intentionally testing delivery. Never use a real person’s number without approval.

### Scheduled jobs do not advance under `pnpm dev`

This is expected. Next.js development provides D1 bindings but not the complete alarm and Workflow runtime. Use `pnpm dev:workers`, `pnpm preview`, or `pnpm test` depending on the behavior being tested.

### Persistent local migrations pass but a Worker test fails

Worker tests create isolated databases and apply every migration independently. The failure is not fixed by resetting persistent local D1; inspect the test output and migration compatibility.
