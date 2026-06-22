# DonAid Verify Demo

DonAid Verify is a prototype for showing a donor what happens after a donation is made. It creates a traceable donation record at a merchant, groups donations into acknowledgements and remittances, models trustee reconciliation and settlement, and exposes donor-facing tracking and audit reports.

This repository is currently a work in progress on the `refactor` branch. The Next.js and Cloudflare OpenNext builds pass, and the application now targets Cloudflare D1. Domain and scheduling refactors are still incomplete.

## Current State

The latest deployment work focused on:

- rebuilding the demo landing page and five merchant journeys;
- creating merchant-specific receipt and print views;
- moving donation creation into the newer collection service layer;
- adding phone-number and WhatsApp OTP activation screens;
- moving the Prisma schema from PostgreSQL to SQLite-compatible Cloudflare D1;
- introducing a baseline schema migration and repeatable demo-data migration;
- adding OpenNext, Wrangler, and request-scoped D1 bindings; and
- reorganizing scheduling, simulation, reconciliation, notification, and tracking code.

### Implemented

- Five interactive donation scenarios.
- Donation creation through a server action and Prisma transaction.
- Structured donation tags containing service, charity, campaign, merchant, point, amount, timestamp, and schema version information.
- Merchant receipt previews and printable receipts.
- Individual donation tracking pages.
- Merchant, campaign, and charity overview/profile pages.
- Better Auth integration with email/password and phone-number OTP support.
- Domain models for acknowledgements, remittances, settlements, bank reconciliation, and donor tracking.
- Scheduled Cloudflare Workflow orchestration and idempotent bank-transfer simulation code.
- Audit report pages for acknowledgement, remittance, settlement, and payment records.
- Local D1 migrations and demo data through Wrangler.
- Cloudflare Worker builds through OpenNext.

### Incomplete or Broken

- Several reporting and timeline queries still use fields from the previous Prisma schema.
- `app/(service)/donations/page.tsx` is an empty tracking-list shell.
- `/account` is a placeholder; menu links to `/ledger` and `/profile` do not have routes.
- Most legacy files under `tests/` are database-mutating scripts; scheduled jobs now have an isolated Workerd+D1 integration suite.
- The `lint` package script still calls `next lint`, which is not supported by the installed Next.js version.
- The generated Worker is about 4.3 MiB after gzip, so it requires the Workers Paid 10 MB bundle limit rather than the Free plan's 3 MB limit.

See [Resume Work](#resume-work) for the recommended repair order.

## Product Flow

The main donor journey is:

1. Select or open a merchant demo.
2. Submit a donation from the simulated checkout.
3. Validate that the selected point belongs to the merchant partnership.
4. Ensure that the partnership has an open acknowledgement.
5. Create the donation and its audit tag through the donation write path.
6. Redirect to a merchant-specific receipt containing the tracking tag.
7. Open `/donations/[tag]` to follow acknowledgement, remittance, settlement, and release progress.
8. Optionally register a phone number and follow the donation through WhatsApp notifications.

Amounts are stored as integer minor units. For example, `100` represents RM1.00.

## Demo Journeys

The demo configuration is defined in `components/demo/index.ts`.

| Route          | Scenario                                  | Seeded merchant    |            Donation amount |
| -------------- | ----------------------------------------- | ------------------ | -------------------------: |
| `/mcgyver`     | Over-the-counter checkout donation        | Mcgyver            |  RM0.08, RM1.00, or RM5.00 |
| `/besco`       | Cause-marketing purchase                  | Verdant Water      | RM0.08 currently submitted |
| `/melodies`    | Online charity gala                       | Melodies For Meals |                    RM75.00 |
| `/airmalaysia` | Membership-points donation                | AirMalaysia        |                     RM7.71 |
| `/chris`       | Casual fundraiser with delayed remittance | Chris              |                    RM25.00 |

Each journey redirects to `/<demo>/receipt/[tag]` after donation creation and provides a print view at `/<demo>/print/[tag]`.

The demo array hardcodes partnership and point IDs `1` through `5`. The seed must therefore run against an empty database in its current form.

The Besco demo configuration declares `100` (RM1.00), but its checkout button currently submits `8` (RM0.08). Resolve that mismatch when resuming the demo refactor.

## Routes

### Public and Demo Routes

| Route                                    | Purpose                                                |
| ---------------------------------------- | ------------------------------------------------------ |
| `/`                                      | Demo selector and product walkthrough                  |
| `/<demo>`                                | Simulated merchant checkout                            |
| `/<demo>/receipt/[tag]`                  | Merchant-specific donation receipt preview             |
| `/<demo>/print/[tag]`                    | Printable receipt                                      |
| `/donations/[tag]`                       | Donor-facing tracking page                             |
| `/track/[id]`                            | Redirect a numeric tracking record to its donation tag |
| `/campaigns` and `/campaigns/[campaign]` | Campaign discovery and details                         |
| `/charities` and `/charities/[charity]`  | Charity discovery and details                          |
| `/merchants` and `/merchants/[merchant]` | Merchant discovery and details                         |
| `/activate` and `/activate/otp`          | Phone-number OTP activation                            |
| `/api/auth/[...all]`                     | Better Auth handler                                    |

### Audit Report Routes

| Route           | Report                 |
| --------------- | ---------------------- |
| `/ack/[report]` | Acknowledgement report |
| `/rem/[report]` | Remittance request     |
| `/rmd/[report]` | Remittance reminder    |
| `/rrc/[report]` | Remittance receipt     |
| `/adv/[report]` | Settlement advice      |
| `/prc/[report]` | Payment receipt        |
| `/sch/[report]` | Settlement report      |

## Architecture

```text
Merchant demo
    -> donation server action
    -> domain verification
    -> acknowledgement + donation transaction
    -> receipt
    -> donor tracking page

Scheduler
    -> acknowledgement rotation
    -> remittance advice
    -> simulated merchant bank credit
    -> bank reconciliation
    -> charity settlement advice
    -> simulated trustee bank debit
    -> settlement reconciliation
    -> tracking updates and notifications
```

### Main Directories

| Directory             | Responsibility                                                                      |
| --------------------- | ----------------------------------------------------------------------------------- |
| `app/`                | Next.js App Router pages, layouts, route handlers, and server actions               |
| `components/`         | Demo, tracking, report, authentication, and shared UI                               |
| `domain/`             | Domain errors, validation, and workflow invariants                                  |
| `repositories/`       | Focused Prisma reads and writes                                                     |
| `services/`           | Donation, collection, remittance, settlement, reporting, and notification workflows |
| `system/`             | Scheduling, simulation, environment guards, and telemetry                           |
| `database/models/`    | Split Prisma schema                                                                 |
| `database/resources/` | Generated Prisma client committed to the repository                                 |
| `database/seed.ts`    | Demo organizations, campaigns, merchants, points, and partnerships                  |
| `simulation/`         | Older manual donation-generation scripts                                            |
| `tests/`              | Older executable integration scripts; not an automated test suite yet               |

### Service Layers

The repository currently contains two generations of service code:

- Newer workflow modules live under `services/collection`, `services/delivery`, `services/banking`, `services/notification`, and `system/`.
- Older report and lifecycle implementations remain in files such as `services/acknowledgment.ts`, `services/remittance.ts`, and `services/settlement.ts`.

These layers overlap. Consolidating them is part of the unfinished refactor.

## Data Model

The Prisma schema uses SQLite semantics for Cloudflare D1 and is split across `database/models/*.prisma`. Application requests construct Prisma with the `DB` D1 binding; `DATABASE_URL` is not used at runtime.

The core chain is:

```text
Service
  -> Partnership
      -> Merchant -> Site -> Point
      -> Campaign -> Charity
      -> Donation
          -> Acknowledgement
              -> Remittance
          -> Settlement
          -> Tracking
```

Bank credits are reconciled to merchant remittances. Bank debits are reconciled to charity settlements. The scheduler and simulation modules model these transfers for the demo.

## Scheduled Jobs

The scheduler has one timer and many independent jobs:

```text
Schedules in D1
      |
      v
DonationScheduler
(one named Durable Object)
      |
      | alarm at the next due time
      v
ScheduledJobRun in D1
(deterministic job ID and status)
      |
      | start or resume
      v
DonationJobWorkflow
(one Workflow per job)
      |
      | idempotent writes and DB verification
      v
COMPLETED in D1

Hourly Cron Trigger --------> check and repair the scheduler alarm
```

D1 is the source of truth for both schedules and job progress. The Durable Object only decides when to wake up, while each Workflow performs one job. If an alarm or Workflow runs more than once, deterministic IDs and retry-safe writes let it continue without creating duplicate results.

When a schedule changes, the write path should update D1 and call `rescheduleDonationScheduler`. The hourly Cron Trigger is a fallback watchdog: it repairs a missing or stale alarm but never runs business jobs itself.

## Local Setup

### Requirements

- Node.js 22.12 or newer
- pnpm
- A Cloudflare account for remote D1 creation and deployment

The installed Prisma client supports Node `^20.19`, `^22.12`, or `>=24`. Node 22.12+ is the simplest shared baseline with Next.js.

### Environment

Create a local `.env` file. Environment files are intentionally ignored by Git.

```dotenv
BETTER_AUTH_SECRET="generate-a-long-random-secret"
BETTER_AUTH_URL="http://localhost:3000"

NEXT_PUBLIC_HOME_URL="http://localhost:3000"
NEXT_PUBLIC_DEMO_URL="http://localhost:3000"

# Required for phone OTP and WhatsApp notifications
WHATSAPP_PHONE_NUMBER_ID=""
WHATSAPP_SYSTEM_USER_ACCESS_TOKEN=""
```

Wrangler provides the local D1 database. No PostgreSQL server or system SQLite installation is required.

### Install and Prepare a Fresh Demo Database

```bash
pnpm install
pnpm exec prisma validate
pnpm run db:generate
pnpm run db:migrate:local
```

Important:

- `0001_initial.sql` creates the schema, `0002_demo_seed.sql` installs the five demo journeys, `0003_workflow_idempotency.sql` adds retry-safe simulation and reconciliation keys, and `0004_scheduled_job_state.sql` adds durable scheduled-job state machines.
- Local D1 state is stored under `.wrangler/` and ignored by Git.
- The named `DonationScheduler` Durable Object keeps one alarm at the next UTC schedule stored in D1. Its alarm discovers deterministic jobs and dispatches one child Workflow per job.
- An hourly Cron Trigger is only a bootstrap and repair watchdog. It re-evaluates D1 and restores or moves the Durable Object alarm; it does not execute domain jobs itself.

### Start Development

```bash
pnpm dev
```

Open `http://localhost:3000`.

To test the actual Workers runtime instead of Node.js development mode:

```bash
pnpm preview
```

The `DonationScheduler` alarm and hourly watchdog are configured through `wrangler.jsonc`. Local `next dev` does not run them; use the Workers preview or the Workerd integration suite when testing scheduled execution. Any code that changes a stored cron expression should call `rescheduleDonationScheduler` after the D1 write so a sleeping alarm moves immediately; the hourly watchdog is the fallback if that call fails or is omitted.

## Commands

| Command                      | Purpose                                      | Current status                                                                        |
| ---------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------- |
| `pnpm dev`                   | Start Next.js with local Cloudflare bindings | Passes after local migrations are applied                                             |
| `pnpm build`                 | Create the production Next.js build          | Passes                                                                                |
| `pnpm preview`               | Build and run locally in the Workers runtime | Passes                                                                                |
| `pnpm deploy`                | Build and deploy through OpenNext            | Requires Cloudflare login, a real D1 database ID, remote migrations, and Workers Paid |
| `pnpm run db:migrate:local`  | Apply schema and demo data to local D1       | Passes                                                                                |
| `pnpm run db:migrate:remote` | Apply schema and demo data to remote D1      | Requires remote D1 setup                                                              |
| `pnpm run cf-typegen`        | Regenerate Cloudflare binding types          | Passes                                                                                |
| `pnpm run test:workers`      | Run scheduled-job tests in Workerd with D1   | Passes                                                                                |
| `pnpm exec tsc --noEmit`     | Type-check the repository                    | Passes                                                                                |
| `pnpm exec prisma validate`  | Validate the split Prisma schema             | Passes                                                                                |
| `pnpm lint`                  | Run linting                                  | Broken because the script calls removed `next lint` behavior                          |

`tests/workers/scheduled-jobs.test.ts` starts a disposable Wrangler Worker, applies all D1 migrations, and exercises retry/recovery behavior in the Workers runtime.

## Resume Work

Recommended order for continuing the refactor:

1. Replace hardcoded demo IDs with stable lookup keys before adding more seed data.
2. Reconcile the Besco checkout amount with its demo configuration.
3. Restore the followed-donations page and decide whether `/ledger`, `/profile`, and `/account` remain in scope.
4. Exercise the legacy report routes against D1 and align any remaining old field assumptions.
5. Replace `next lint` with an ESLint command and add a dedicated type-check script.
6. Convert the remaining database-mutating files in `tests/` into isolated tests using local D1 setup and teardown.
7. Add CI checks for Prisma generation, local migrations, type-checking, OpenNext build, and deployment dry run.

## Deployment Notes

Cloudflare Workers and D1 are configured, but the checked-in D1 ID is intentionally a local placeholder.

To provision and deploy:

```bash
pnpm wrangler login
pnpm wrangler d1 create donaid-demo
# Replace database_id in wrangler.jsonc with the returned UUID.
pnpm run db:migrate:remote
pnpm deploy
```

Before production use:

- monitor Durable Object alarm failures, increasing scheduled-job failure counts, and child Workflow execution history;
- use managed secrets for database, Better Auth, and WhatsApp credentials;
- prevent simulation jobs from running in production unless explicitly enabled;
- add structured logging and monitoring around scheduled financial workflows; and
- expand automated coverage for donation tagging and the remaining settlement transitions.
