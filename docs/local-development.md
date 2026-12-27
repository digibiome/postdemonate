# Local Development

## Environment

Copy the committed template, then replace the placeholder secrets with long random values (for example `openssl rand -hex 32`):

```bash
cp .env.example .env
```

`DATABASE_URL` points at Postgres. The default targets a local server with a `postdonate` role and database; a [Neon](https://neon.tech) development branch works too. Use Neon's pooled host for `DATABASE_URL` and the direct host for `DATABASE_URL_UNPOOLED`, which Prisma migrations use.

The application URLs default to `http://localhost:3000`. The VAPID values may remain empty unless you are working on browser notifications.

Set `GROUND_ENABLED="true"` to use the [staff controls](demo-guide.md#move-a-donation-along-during-a-live-demo) at `http://localhost:3000/ground`. They need no sign-in under `pnpm dev`.

Environment files other than `.env.example` are ignored by Git. Never commit real credentials.

## Prepare the Database

Create the local role and database once (skip this when using a Neon branch):

```bash
createuser --superuser --pwprompt postdonate   # password: postdonate, matching .env.example
createdb --owner postdonate postdonate
```

The integration tests create and drop disposable databases, so the test role needs permission to create databases.

Then install dependencies and apply migrations:

```bash
pnpm install
pnpm exec prisma validate
pnpm run db:generate
pnpm run db:migrate
```

Migrations live in `database/migrations/<number>_<name>/migration.sql`. The `0002_demo_seed` migration seeds the demo organizations, campaigns, merchants, and journeys, so nothing loads without it.

Inspect applied migrations and tables with `psql "$DATABASE_URL"` or `pnpm run db:studio`:

```bash
psql "$DATABASE_URL" -c 'SELECT migration_name FROM _prisma_migrations ORDER BY started_at;'
psql "$DATABASE_URL" -c '\d "TrackerProfile"'
```

When changing the Prisma schema:

1. add the next numbered migration directory (`pnpm exec prisma migrate diff --from-config-datasource --to-schema database/models --script` prints the SQL against your migrated local database);
2. regenerate and commit `database/resources/`;
3. apply the migration with `pnpm run db:migrate`; and
4. verify the table or column directly in the local database.

Integration tests use disposable databases and do not replace this persistent migration check.

## Runtime Modes

| Command      | Runtime                                     | Use it for                                             |
| ------------ | ------------------------------------------- | ------------------------------------------------------ |
| `pnpm dev`   | Next.js development with the Workflow SDK   | UI, routes, server actions, and the scheduler pipeline |
| `pnpm build` | Production Next.js build, workflows bundled | Build verification before a deployment                 |
| `pnpm start` | Next.js production server                   | Production-shaped local smoke tests after `pnpm build` |

`pnpm dev` runs the scheduler. Workflows execute in-process through the Workflow SDK's Local World, which keeps run state under `.workflow-data/`. A donation starts the scheduler chain if it is not already running. Workflow sleeps only advance while the dev server runs; after a restart, the next donation resumes the chain from its persisted position. Inspect runs with `pnpm exec workflow web`. See [Scheduling](scheduling.md).

## Complete Command Reference

| Command                        | Purpose                                                                |
| ------------------------------ | ---------------------------------------------------------------------- |
| `pnpm dev`                     | Start Next.js development, including workflows                         |
| `pnpm build`                   | Create the production Next.js build                                    |
| `pnpm start`                   | Start the previously built Next.js server                              |
| `pnpm run db:generate`         | Regenerate the committed Prisma client                                 |
| `pnpm run db:migrate`          | Apply pending migrations to `DATABASE_URL`                             |
| `pnpm run db:reset`            | Drop all data and reapply migrations (asks Prisma to reset)            |
| `pnpm run db:studio`           | Browse the database in Prisma Studio                                   |
| `pnpm docs:check`              | Check Markdown formatting and repository-local links                   |
| `pnpm test`                    | Run the integration suite against disposable databases                 |
| `pnpm run test:integration`    | Run the same Vitest suite directly                                     |
| `pnpm run test:e2e`            | Run the browser tests in Chromium, Firefox, and WebKit                 |
| `pnpm run test:e2e:ui`         | Open Playwright’s interactive runner                                   |
| `pnpm run test:e2e:production` | After a build, run the browser tests against it                        |
| `pnpm run test:e2e:dev`        | Run the browser tests that only work in development                    |
| `pnpm staff list`              | List, `add` or `remove` [staff accounts](deployment.md#staff-controls) |
| `pnpm check:actions`           | After a build, check that only actions can be called                   |
| `pnpm check:exceptions`        | Check that no lint exceptions were added since `origin/main`           |
| `pnpm check:unused`            | Find unused files, exports and packages with knip                      |
| `pnpm format`                  | Format every file with Prettier                                        |
| `pnpm format:check`            | Check that every file is formatted                                     |
| `pnpm typecheck`               | Type-check the repository                                              |
| `pnpm lint`                    | Run ESLint, excluding generated Prisma output                          |
| `pnpm exec prisma validate`    | Validate the split Prisma schema                                       |

Production migrations run during Vercel production builds. See [Deployment](deployment.md).

## Reset Local State

Reset only when you intentionally want to delete all local donations, accounts, schedules, and workflow history:

```bash
# Stop every local Next.js and Playwright process first.
pnpm run db:reset
rm -rf .workflow-data
```

This affects only the database in `DATABASE_URL`. Check it is not a shared Neon branch first.

## Troubleshooting

### Missing table or demo journeys

Run `pnpm run db:migrate`, then inspect `_prisma_migrations`. If migration history exists but the database is inconsistent and no local data must be preserved, perform the full local reset.

### `pnpm install` fails with `ERR_PNPM_LOCKFILE_CONFIG_MISMATCH`

The lockfile needs pnpm 11, which `package.json#packageManager` pins. Run `corepack enable` (or `corepack prepare pnpm@11.7.0 --activate`) and install again.

### Port 3000 is already in use

Stop the earlier Next.js or Playwright process. Do not silently continue on another port unless `.env` URLs and the test base URL are updated consistently.

### Password reset or confirmation emails do not arrive

Outside production, emails are not sent. They are appended to `.email-outbox.jsonl`, one JSON object per line; open the link from the newest line. To send real ones, set `RESEND_API_KEY`, `EMAIL_FROM` and `EMAIL_DELIVERY=live`, and restart the server.

### Browser notifications do not arrive

Outside production, notifications are not sent. They are appended to `.push-outbox.jsonl`, one JSON object per line. To receive real ones locally, run `pnpm exec web-push generate-vapid-keys`, set the three `VAPID_*` values and `PUSH_DELIVERY=live`, restart the server, and turn on notifications again. An unrecognised `PUSH_DELIVERY` value is an error rather than a guess.

### Scheduled jobs do not advance

Confirm the dev server is running and has received a donation since it started, or call the scheduler watchdog: `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/scheduler`. Then inspect `SchedulerState` and `ScheduledJobRun` in the database and the runs in `pnpm exec workflow web`.

### Integration tests cannot create databases

The suite connects to `TEST_DATABASE_URL`, or `DATABASE_URL` when that is unset, and creates databases on that server. The role needs the `CREATEDB` privilege.
