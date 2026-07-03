# DonAid Play

DonAid Play is the new implementation of the DonAid Verify prototype. It shows a donor what happens after a donation is made, creates a traceable donation record at a merchant, groups donations into acknowledgements and remittances, models trustee reconciliation and settlement, and exposes donor-facing tracking and audit reports.

This repository is under active development on `main` and is independent from the [existing live demo](https://github.com/donaidsystem/demo). The application runs on Next.js and Cloudflare Workers with D1, a Durable Object scheduler, and one Workflow per scheduled job. The core donation-to-settlement path, donor tracking vertical slice, activation flow, and current-schema audit reports are implemented and tested; older service modules are still being consolidated.

## Implemented Features

### Donation Experience

- Five interactive merchant journeys: over-the-counter, cause marketing, online campaign, membership points, and casual fundraising.
- D1-backed demo journey metadata with stable keys instead of application code depending on seed-order IDs.
- Donation creation through a validated server action and Prisma transaction.
- Structured donation tags containing service, charity, campaign, merchant, point, amount, timestamp, and schema-version information.
- Merchant-specific receipt previews, printable receipts, QR tracking links, and direct "skip to QR code" demos.
- Merchant, campaign, and charity index and profile pages.

### Donor Tracking and Accounts

- Responsive tracking pages with partner and charity identities, all seven donation lifecycle statuses, role progress, and four audit stages.
- Expandable audit timelines linking each donation to its acknowledgement, remittance, reminder, settlement, and reconciliation evidence when available.
- Donation summary and tracking-guide overlays for mobile and desktop.
- Anonymous sessions plus secure follow and unfollow actions, with a followed-donations list for activated users.
- Better Auth email/password and phone-number OTP support.
- Phone activation with validated return/follow intent, server-enforced resend cooldown, phone-number change, and automatic donation following after verification.
- WhatsApp notification message generation for donation lifecycle updates.

### Financial Workflow and Audit

- Domain and D1 models for acknowledgements, remittances, settlement advices, payment schedules, bank records, reconciliation, and donor tracking.
- Retry-safe scheduled acknowledgement rotation, remittance advice and reminder issuance, merchant credit simulation, incoming reconciliation, settlement issuance, trustee debit simulation, outgoing reconciliation, and donation release.
- One aggregate trustee payment schedule (`PAY`) with one settlement advice (`ADV`) per charity, preserving links back to source remittances.
- Public ACK, REM, RMD, ADV, PAY/SCH, and combined credit/debit REC audit reports with donation highlighting.
- Permanent redirects from legacy RRC and PRC reconciliation receipt URLs to the combined REC report.

### Runtime and Verification

- SQLite-compatible Prisma schema running on Cloudflare D1.
- Repeatable schema and demo-data migrations, including stable demo journey configuration.
- OpenNext Cloudflare Worker output with D1, Durable Object, Workflow, service, static asset, and hourly Cron bindings.
- D1-backed scheduling with one named Durable Object alarm and one Cloudflare Workflow per due job.
- Deterministic scheduled-job IDs, persisted immutable plans, retry-safe writes, and stored-result verification.
- Disposable Workerd+D1 integration suites covering donation creation, tracking, activation intent, scheduled jobs, and the complete donation-to-release workflow.

## Work in Progress and Known Gaps

### Product Work

- **Profile:** `/profile` currently shows only a phone number and sign-out control. Account details, settings, notification preferences, and useful navigation are not implemented.
- **Trustee ledger:** the ledger remains in the product plan. The menu already links to `/ledger`, but the route and public accounting view have not been built.
- **Browser coverage:** backend and Worker behavior is tested, but checkout, receipt, tracking, report navigation, and activation still need automated browser end-to-end coverage.

### Technical Work

- **Linting:** `pnpm lint` scans generated `.next` and `.open-next` output and does not complete in a reasonable time. Linting application paths directly currently reports 9 errors and 40 warnings, including internal `<a>` navigation, React hook/ref violations, explicit `any` uses, and an obsolete `@ts-ignore`.
- **Legacy cleanup:** disabled compatibility entry points remain in `services/acknowledgment.ts`, `services/donation.ts`, `services/remittance.ts`, `services/settlement.ts`, and older placeholder tracking/report components. Current routes use the newer collection, delivery, banking, reporting, and tracking modules.
- **CI:** there is no checked-in CI workflow for migrations, Prisma generation, type-checking, tests, lint, the OpenNext build, or a Wrangler deployment dry run.

See [Resume Work](#resume-work) for the recommended order.

## Product Flow

The main donor journey is:

1. Select or open a merchant demo.
2. Submit a donation from the simulated checkout.
3. Validate that the selected point belongs to the merchant partnership.
4. Ensure that the partnership has an open acknowledgement.
5. Create the donation and its audit tag through the donation write path.
6. Redirect to a merchant-specific receipt containing the tracking tag.
7. Open `/donations/[tag]` to view the donation summary, current owner/status, timeline, and linked audit reports.
8. Optionally activate a phone number and follow the donation through WhatsApp notifications.

Amounts are stored as integer minor units. For example, `100` represents RM1.00.

## Demo Journeys

Demo metadata and topology are stored in the `DemoJourney` table, seeded by `database/migrations/0006_demo_journeys.sql`, and read through `services/demo.ts`.

| Route          | Scenario                                  | Seeded merchant    |           Donation amount |
| -------------- | ----------------------------------------- | ------------------ | ------------------------: |
| `/mcgyver`     | Over-the-counter checkout donation        | Mcgyver            | RM0.08, RM1.00, or RM5.00 |
| `/besco`       | Cause-marketing purchase                  | Verdant Water      |                    RM1.00 |
| `/melodies`    | Online charity gala                       | Melodies For Meals |                   RM75.00 |
| `/airmalaysia` | Membership-points donation                | AirMalaysia        |                    RM7.71 |
| `/chris`       | Casual fundraiser with delayed remittance | Chris              |                   RM25.00 |

Each journey redirects to `/<demo>/receipt/[tag]` after donation creation and provides a print view at `/<demo>/print/[tag]`.

Each journey resolves its partnership and point through stable merchant, campaign, service, site, and point identifiers during migration. The checkout UIs submit the journey's stored `defaultAmount`.

## Routes

### Public and Demo Routes

| Route                                    | Purpose                                                |
| ---------------------------------------- | ------------------------------------------------------ |
| `/`                                      | Demo selector and product walkthrough                  |
| `/<demo>`                                | Simulated merchant checkout                            |
| `/<demo>/receipt/[tag]`                  | Merchant-specific donation receipt preview             |
| `/<demo>/print/[tag]`                    | Printable receipt                                      |
| `/donations`                             | Current user's followed donations                      |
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

| Route                            | Report                                | Current state       |
| -------------------------------- | ------------------------------------- | ------------------- |
| `/ack/[report]`                  | Acknowledgement                       | Working             |
| `/rem/[report]`                  | Remittance advice                     | Working             |
| `/rmd/[report]`                  | Remittance reminder                   | Working             |
| `/adv/[report]`                  | Charity payment advice                | Working             |
| `/sch/[report]`                  | Trustee payment schedule              | Working             |
| `/rec/[report]`                  | Combined credit/debit reconciliation  | Working             |
| `/rrc/[report]`, `/prc/[report]` | Legacy reconciliation receipt aliases | Permanent redirects |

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
    -> standalone bank reconciliation (00:00)
    -> trustee payment schedule + charity settlement advices
    -> simulated trustee bank debit
    -> collector due / settler due (preliminary reconciliation, then overdue marking)
    -> tracking updates and notifications

Same-minute simulation jobs run before any job that plans reconciliation: standalone `reconcile-trustee` at 00:00, `collect-overdue-remittances` (collector due), and `settle-overdue-settlements` (settler due). Prepare is blocked while an incomplete simulation for that entity is still due at or before the pipeline minute.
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
| `simulation/`         | Shared deterministic donation and bank-record generation helpers                    |
| `tests/`              | Isolated Workerd+D1 integration suites                                              |

### Service Layers

The repository currently contains an active service layer and disabled legacy compatibility entry points:

- Active workflow modules live under `services/collection`, `services/delivery`, `services/banking`, `services/notification`, and `system/`.
- Legacy entry points remain in `services/acknowledgment.ts`, `services/donation.ts`, `services/remittance.ts`, and `services/settlement.ts`; their exported operations throw migration TODO errors instead of implementing the current workflow.

Removing or migrating those compatibility entry points is part of the unfinished refactor.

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
- `0002_demo_seed.sql` installs the organizations, campaigns, merchants, points, and partnerships used by the five demos.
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

| Command                      | Purpose                                      | Current status                                                                  |
| ---------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------- |
| `pnpm dev`                   | Start Next.js with local Cloudflare bindings | Passes after local migrations are applied                                       |
| `pnpm build`                 | Create the production Next.js build          | Passes                                                                          |
| `pnpm preview`               | Build and run locally in the Workers runtime | Passes                                                                          |
| `pnpm deploy`                | Build and deploy through OpenNext            | Requires Cloudflare login, a real D1 database ID, and remote migrations         |
| `pnpm run db:migrate:local`  | Apply schema and demo data to local D1       | Passes                                                                          |
| `pnpm run db:migrate:remote` | Apply schema and demo data to remote D1      | Requires remote D1 setup                                                        |
| `pnpm run cf-typegen`        | Regenerate Cloudflare binding types          | Passes                                                                          |
| `pnpm test`                  | Run the primary local test suite             | Passes                                                                          |
| `pnpm run test:workers`      | Run all Worker integration tests with D1     | Passes                                                                          |
| `pnpm typecheck`             | Type-check the repository                    | Passes                                                                          |
| `pnpm exec prisma validate`  | Validate the split Prisma schema             | Passes                                                                          |
| `pnpm lint`                  | Run ESLint with the Next.js flat config      | Needs generated-output ignores; application paths have 9 errors and 40 warnings |

### Testing Strategy

`pnpm test` is the primary local confidence check for donation collection, tracking, activation intent, the scheduler, and the financial workflow. Each integration test file starts a disposable Workerd runtime, applies every D1 migration to an isolated database, and uses local D1, Durable Object, and Workflow bindings. Test files run serially to avoid local runtime contention. The suite currently runs 34 tests.

- `tests/workers/donation.test.ts` replaces the partnership-registration and donation scripts with assertions for all five seeded journeys, real donation creation, acknowledgement linkage, and invalid merchant-point combinations.
- `tests/workers/tracking.test.ts` covers secure follow/unfollow, tracking reads, tracker upsert, status transition, and deletion.
- `tests/workers/tracking-presentation.test.ts` covers all seven status mappings and DON/DLY/REM/DLV transitions, report links, optional relations, and default expansion.
- `tests/workers/activation-intent.test.ts` covers redirect/follow intent validation and exact OTP cooldown boundaries without sending messages.
- `tests/workers/scheduled-jobs.test.ts` replaces the acknowledgement, remittance, settlement, simulation, reconciliation, and duplicate merchant scripts with retry-safe scheduled-job and end-to-end release coverage.

Two tests exercise the production orchestration boundary rather than calling job phases directly: one starts the real `DonationJobWorkflow` through its local Workflow binding, and one lets the `DonationScheduler` alarm discover a due job, dispatch its child Workflow, and persist the verified result in D1.

Treat this as Worker integration and backend end-to-end coverage. Add small pure unit tests for domain rules as those rules change, and add browser end-to-end tests separately for donor checkout, receipt, tracking, and activation journeys. Browser tests should not be responsible for proving scheduler retry safety or D1 reconciliation invariants.

## Resume Work

Recommended order for continuing development:

1. Finish the profile and notification-settings experience.
2. Implement the planned `/ledger` route as the public trustee accounting view for remitted credits, released debits, balances, and linked REC evidence.
3. Make `pnpm lint` bounded and green by ignoring generated output, fixing the nine application errors, and removing obsolete placeholder and compatibility code.
4. Remove or migrate the disabled legacy service entry points after confirming that no external consumer still depends on them.
5. Add browser end-to-end coverage and CI checks for Prisma generation, migrations, type-checking, lint, Worker tests, the OpenNext build, and Wrangler deployment dry runs.

## Deployment Notes

Cloudflare Workers, Workflows, Durable Objects, and D1 are configured in `wrangler.jsonc`. Treat the checked-in database identifiers as environment-specific and verify the target account and database before applying remote migrations or deploying.

The current Wrangler dry run reports approximately 4.54 MiB after gzip. This exceeds the [Workers Free 3 MB limit](https://developers.cloudflare.com/workers/platform/limits/#worker-size) but is supported by the subscribed Workers Paid plan's 10 MB limit. The Base UI dependency is patched through `pnpm-workspace.yaml` to remove a redundant dialog-state property that previously caused a duplicate-key bundle warning.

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
- add structured logging and monitoring around scheduled financial workflows;
- monitor compressed bundle growth against the Workers Paid 10 MB limit; and
- add browser end-to-end coverage for the donor-facing journeys.
