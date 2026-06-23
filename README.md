# DonAid Play

DonAid Play is the new implementation of the DonAid Verify prototype. It shows a donor what happens after a donation is made, creates a traceable donation record at a merchant, groups donations into acknowledgements and remittances, models trustee reconciliation and settlement, and exposes donor-facing tracking and audit reports.

This repository is under active development on `main` and is independent from the [existing live demo](https://github.com/donaidsystem/demo). The application runs on Next.js and Cloudflare Workers with D1, a Durable Object scheduler, and one Workflow per scheduled job. The core donation-to-settlement path is implemented and tested, but donor tracking, several audit reports, and older service modules are still being migrated.

## Current State

Recent development has focused on:

- rebuilding the demo landing page and five merchant journeys;
- creating merchant-specific receipt and print views;
- moving donation creation into the newer collection service layer;
- adding phone-number and WhatsApp OTP activation screens;
- moving the Prisma schema from PostgreSQL to SQLite-compatible Cloudflare D1;
- introducing repeatable D1 schema and demo-data migrations;
- adding OpenNext, Wrangler, and request-scoped D1 bindings;
- replacing timer-driven in-process jobs with a D1-backed Durable Object and Cloudflare Workflows;
- making scheduled acknowledgement, remittance, simulation, reconciliation, and settlement operations retry-safe;
- issuing one payment schedule (`PAY`) with per-charity settlement advices (`ADV`); and
- splitting shared tag, money, date, text, cron, due-date, retry, and receipt-printing utilities by responsibility.

### Implemented

- Five interactive donation scenarios.
- Donation creation through a server action and Prisma transaction.
- Structured donation tags containing service, charity, campaign, merchant, point, amount, timestamp, and schema version information.
- Merchant receipt previews and printable receipts.
- Individual donation tracking pages with the current donation summary and partial timeline UI.
- Merchant, campaign, and charity overview/profile pages.
- Better Auth integration with email/password and phone-number OTP support.
- Domain models for acknowledgements, remittances, settlements, bank reconciliation, and donor tracking.
- Scheduled Cloudflare Workflow orchestration with deterministic job IDs, persisted plans, result verification, and retry-safe writes.
- End-to-end settlement issuance, including one `PAY` record, per-charity `ADV` records, simulated trustee debits, reconciliation, and donation release.
- Working settlement-advice and payment-schedule audit pages.
- Local D1 migrations and demo data through Wrangler.
- Cloudflare Worker builds through OpenNext.

### Incomplete or Broken

- Acknowledgement, remittance, reminder, remittance-receipt, and payment-receipt report routes currently return 404 while their queries and layouts are migrated to the D1 schema.
- Several donor timeline stages and follow-state components remain TODO placeholders.
- `app/(service)/donations/page.tsx` is an empty tracking-list shell.
- `/profile` only exposes basic session state and sign-out; the menu link to `/ledger` has no route.
- Legacy database-mutating scripts have been replaced with isolated Workerd+D1 donation, tracking, and scheduled-job suites.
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
7. Open `/donations/[tag]` to view the donation summary and the currently migrated tracking stages.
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
| `/profile`                               | Basic session profile and sign-out                     |
| `/terms`                                 | Terms and privacy information                          |
| `/api/auth/[...all]`                     | Better Auth handler                                    |

### Audit Report Routes

| Route           | Report                     | Current state |
| --------------- | -------------------------- | ------------- |
| `/ack/[report]` | Acknowledgement            | Not migrated  |
| `/rem/[report]` | Remittance advice          | Not migrated  |
| `/rmd/[report]` | Remittance reminder        | Not migrated  |
| `/rrc/[report]` | Remittance receipt         | Not migrated  |
| `/adv/[report]` | Charity settlement advice  | Working       |
| `/prc/[report]` | Settlement payment receipt | Not migrated  |
| `/sch/[report]` | Trustee payment schedule   | Working       |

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
    -> trustee payment schedule + charity settlement advices
    -> simulated trustee bank debit
    -> settlement reconciliation
    -> tracking updates and notifications
```

### Main Directories

| Directory             | Responsibility                                                                      |
| --------------------- | ----------------------------------------------------------------------------------- |
| `app/`                | Next.js App Router pages, layouts, route handlers, and server actions               |
| `components/`         | Demo, tracking, report, authentication, and shared UI                               |
| `domain/`             | Domain errors, validation, workflow invariants, and deterministic tag helpers       |
| `libraries/`          | Focused formatting, authentication, Prisma, environment, and UI utilities           |
| `repositories/`       | Focused Prisma reads and writes                                                     |
| `services/`           | Donation, collection, remittance, settlement, reporting, and notification workflows |
| `system/`             | Scheduling, simulation, environment guards, and telemetry                           |
| `database/models/`    | Split Prisma schema                                                                 |
| `database/resources/` | Generated Prisma client committed to the repository                                 |
| `database/seed.ts`    | Demo organizations, campaigns, merchants, points, and partnerships                  |
| `simulation/`         | Older manual donation-generation scripts                                            |
| `tests/`              | Workerd+D1 scheduled-job suite plus older database-mutating scripts                 |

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
          -> Settlement -> PaymentSchedule
          -> Tracking
```

Bank credits are reconciled to merchant remittances. Eligible remitted donations are grouped by charity into settlement advices under one trustee payment schedule. Simulated bank debits are then reconciled to those advices before donations are marked released.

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

D1 is the source of truth for both schedules and job progress. The Durable Object only decides when to wake up, while each Workflow performs one job. Every job persists a deterministic ID, immutable plan, status, attempts, and result key. Repeated or concurrent delivery is safe because writes are idempotent and completion verifies the stored result against the plan.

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

- `0001_initial.sql` creates the schema.
- `0002_demo_seed.sql` installs the five demo journeys.
- `0003_workflow_idempotency.sql` adds retry-safe simulation and reconciliation keys.
- `0004_scheduled_job_state.sql` adds durable scheduled-job state machines.
- `0005_settlement_adv_pay.sql` adds trustee payment schedules, links settlement advices to them, and enforces unique remittance-to-settlement links.
- `0006_demo_journeys.sql` adds stable demo journey keys and metadata without depending on seed-order IDs.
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
| `pnpm test`                  | Run the primary local test suite             | Passes                                                                                |
| `pnpm run test:workers`      | Run scheduled-job tests in Workerd with D1   | Passes                                                                                |
| `pnpm exec tsc --noEmit`     | Type-check the repository                    | Passes                                                                                |
| `pnpm exec prisma validate`  | Validate the split Prisma schema             | Passes                                                                                |
| `pnpm lint`                  | Run ESLint with the Next.js flat config      | Fails on generated `.open-next` output and existing application lint errors           |

### Testing Strategy

`pnpm test` is the primary local confidence check for donation collection, tracking, the scheduler, and the financial workflow. Each test file starts a disposable Workerd runtime, applies every D1 migration to an isolated database, and uses local D1, Durable Object, and Workflow bindings. Test files run serially to avoid local runtime contention. The suite currently runs 19 tests.

- `tests/workers/donation.test.ts` replaces the partnership-registration and donation scripts with assertions for all five seeded journeys, real donation creation, acknowledgement linkage, and invalid merchant-point combinations.
- `tests/workers/tracking.test.ts` replaces the tracking placeholder with tracker upsert, status transition, and deletion coverage.
- `tests/workers/scheduled-jobs.test.ts` replaces the acknowledgement, remittance, settlement, simulation, reconciliation, and duplicate merchant scripts with retry-safe scheduled-job and end-to-end release coverage.

Two tests exercise the production orchestration boundary rather than calling job phases directly: one starts the real `DonationJobWorkflow` through its local Workflow binding, and one lets the `DonationScheduler` alarm discover a due job, dispatch its child Workflow, and persist the verified result in D1.

Treat this as Worker integration and backend end-to-end coverage. Add small pure unit tests for domain rules as those rules change, and add browser end-to-end tests separately for donor checkout, receipt, tracking, and activation journeys. Browser tests should not be responsible for proving scheduler retry safety or D1 reconciliation invariants.

## Resume Work

Recommended order for continuing development:

1. Restore the followed-donations page and finish the profile and session-backed follow flow; decide whether `/ledger` remains in scope.
2. Restore the five audit report routes that still return 404 and finish the donor timeline stages against the current D1 relations.
3. Add a dedicated type-check script.
4. Add CI checks for Prisma generation, local migrations, type-checking, OpenNext build, and deployment dry run.

## Deployment Notes

Cloudflare Workers, Workflows, Durable Objects, and D1 are configured in `wrangler.jsonc`. Treat the checked-in database identifiers as environment-specific and verify the target account and database before applying remote migrations or deploying.

To provision and deploy:

```bash
pnpm wrangler login
# Create a D1 database only when provisioning a new environment:
pnpm wrangler d1 create donaid-demo
# Set the intended database IDs in wrangler.jsonc before continuing.
pnpm run db:migrate:remote
pnpm deploy
```

Before production use:

- monitor Durable Object alarm failures, increasing scheduled-job failure counts, and child Workflow execution history;
- use managed secrets for database, Better Auth, and WhatsApp credentials;
- prevent simulation jobs from running in production unless explicitly enabled;
- add structured logging and monitoring around scheduled financial workflows; and
- expand automated coverage for donation tagging and the remaining settlement transitions.
