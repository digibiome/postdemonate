# Deployment

Postdonate Play runs on Vercel with Neon Postgres databases. The Vercel project is `postdemonate` (functions in `sin1`, Singapore). Production uses the Neon project `postdemonate` and previews use `postdemonate-preview`, both in `aws-ap-southeast-1`. `vercel.json` sets the function region and the weekly scheduler watchdog cron.

## Domains

Production is served at `https://demo.postdonate.com` (a CNAME to `cname.vercel-dns.com` in the `postdonate.com` zone at Porkbun) and at `https://postdemonate.vercel.app`. `BETTER_AUTH_URL`, `NEXT_PUBLIC_HOME_URL` and `NEXT_PUBLIC_DEMO_URL` are set to `https://demo.postdonate.com`, so sign-in works only on that address.

## Environment Variables

Set these in the Vercel project for Production (and Preview where noted):

| Variable                | Purpose                                                            |
| ----------------------- | ------------------------------------------------------------------ |
| `DATABASE_URL`          | Neon **pooled** connection string, used at runtime                 |
| `DATABASE_URL_UNPOOLED` | Neon **direct** connection string, used by `prisma migrate deploy` |
| `MIGRATE_PREVIEW`       | `true` lets preview builds migrate their database. Preview only    |
| `BETTER_AUTH_SECRET`    | Long random secret                                                 |
| `CRON_SECRET`           | Long random secret; Vercel Cron sends it to the watchdog route     |
| `BETTER_AUTH_URL`       | Public base URL                                                    |
| `NEXT_PUBLIC_HOME_URL`  | Public base URL (inlined at build time)                            |
| `NEXT_PUBLIC_DEMO_URL`  | Public base URL (inlined at build time); receipt QR codes use it   |
| `VAPID_PUBLIC_KEY`      | Browser notifications: key browsers subscribe with                 |
| `VAPID_PRIVATE_KEY`     | Browser notifications: signs each message; keep secret             |
| `VAPID_SUBJECT`         | Browser notifications: `mailto:` or `https:` contact address       |
| `RESEND_API_KEY`        | Password reset: Resend key that may send email; keep secret        |
| `EMAIL_FROM`            | Password reset: sender, on a domain verified in Resend             |
| `GROUND_ENABLED`        | Staff controls: `true` turns `/ground` on. Production only         |
| `GROUND_USERNAME`       | Staff controls: username                                           |
| `GROUND_PASSWORD`       | Staff controls: password, at least 13 characters; keep secret      |

The server checks these settings when it starts and logs `Check the environment settings` with the name of each one that is missing or badly formed. It keeps running, and only what needs that setting fails. Add new settings to `system/settings.ts`, or to `libraries/public-settings.ts` when browser code reads them.

Generate the VAPID pair once with `pnpm exec web-push generate-vapid-keys` and keep it: changing the keys cuts off everyone already subscribed. Without `VAPID_PUBLIC_KEY`, donors can still follow donations but cannot turn on notifications. Production always sends for real and refuses `PUSH_DELIVERY=local`.

Without `RESEND_API_KEY` and `EMAIL_FROM`, the reset page tells people that email cannot be sent. Before setting them, verify the sending domain in Resend, which needs DNS records at Porkbun, and leave click tracking off so reset links are not rewritten. If Resend refuses an email, the person is not told; look for `Resend refused an email` in the logs. Production refuses `EMAIL_DELIVERY=local`.

Receipt QR codes use `NEXT_PUBLIC_DEMO_URL`. If it is unset (for example in Preview), they fall back to the deployment's own URL (`NEXT_PUBLIC_VERCEL_URL`), so a preview does not send donors to production.

## Staff Controls

`/ground` lets staff move donations along by hand during a live demo; the [Product Walkthrough](demo-guide.md#move-a-donation-along-during-a-live-demo) describes using it. It returns 404 until `GROUND_ENABLED` is `true` and both `GROUND_USERNAME` and a `GROUND_PASSWORD` of at least 13 characters are set. Like every setting, a change takes effect on the next deployment.

A sign-in lasts 12 hours, and changing the username or password ends every sign-in. After ten wrong passwords in 15 minutes, an address has to wait.

Previews have their own database, so using it there does not move live donations.

## Deploy

The Vercel project is not connected to Git: a private repository owned by a GitHub organization needs a Vercel Pro plan to connect. Deploy from a checkout with the Vercel CLI:

```bash
pnpm dlx vercel@latest link      # once, select the postdemonate project
pnpm dlx vercel@latest deploy --prod
```

Vercel runs `pnpm vercel-build` (`scripts/vercel-build.mjs`). On production deployments it applies pending Prisma migrations to Neon with `DATABASE_URL_UNPOOLED` before running `next build`. Preview deployments apply theirs to the preview database, as described below.

Production migrations and deployment are explicit production actions. CI builds but never deploys or migrates remote databases.

## Preview Database

Previews use a separate Neon project, so nothing done on a preview reaches the live demo. `DATABASE_URL` and `DATABASE_URL_UNPOOLED` each have one value for Production and another for Preview in Vercel. The preview database is built from the migrations, which also load the demo shops and campaigns. It holds no production data: never copy production into it, because production has real email addresses and password hashes.

It is a separate project, not a branch of the production one, because Neon's free compute allowance is counted per project. If previews use up theirs, the live demo keeps running.

Preview builds apply pending migrations when `MIGRATE_PREVIEW` is `true`. Never set it while Preview points at the production database.

All previews share this one database, so a migration from one pull request stays there when you preview another. If that breaks a preview, or you edited a migration after previewing it, empty the database and redeploy the preview. Check that the connection string is the preview project's first:

```bash
psql "$PREVIEW_DATABASE_URL_UNPOOLED" -c 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'
```

## Starting the Scheduler

A production deployment does not start the scheduler by itself. It starts or resumes when any of these happens:

- a donation is created;
- the weekly watchdog cron runs (Mondays 03:17 UTC); or
- an operator calls the watchdog:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://demo.postdonate.com/api/cron/scheduler
```

The scheduler chain starts each new run on the latest deployment, so it picks up new code without a restart. See [Scheduling](scheduling.md).

## Release Verification

A successful build is not sufficient release proof. Verify:

1. local validation and tests;
2. the build log shows migrations applied (or none pending) and `Compiled workflows`;
3. the live application over HTTP;
4. the watchdog route returns the scheduler position; and
5. a real scheduled job reaches `COMPLETED` in `ScheduledJobRun`, with its runs visible under the project's Workflow observability tab in the Vercel dashboard.

## Operational Requirements

- Monitor scheduled-job failure counts (`ScheduledJobRun.failureCount`, `FAILED` status) and failed workflow runs.
- Store Better Auth, cron, VAPID, and Resend credentials as encrypted environment variables.
- Prevent simulation jobs from running in production unless they are explicitly enabled.
- Keep structured logs and monitoring around scheduled financial workflows.
- Expand browser end-to-end coverage for donor-facing journeys.
