# DonAid Verify Demo

DonAid Verify is a prototype for showing a donor what happens after a donation is made. It creates a traceable donation record at a merchant, groups donations into acknowledgements and remittances, models trustee reconciliation and settlement, and exposes donor-facing tracking and audit reports.

This repository is currently a work in progress on the `refactor` branch. It is useful as a product demo and domain prototype, but the refactor is not yet build-clean or deployment-ready.

## Current State

The latest work, committed on June 6, 2026 as `bfce887`, focused on:

- rebuilding the demo landing page and five merchant journeys;
- creating merchant-specific receipt and print views;
- moving donation creation into the newer collection service layer;
- adding phone-number and WhatsApp OTP activation screens;
- moving the Prisma schema from `prisma/` to `database/models/`;
- introducing generated Prisma resources in `database/resources/`; and
- reorganizing scheduling, simulation, reconciliation, notification, and tracking code.

The `refactor` branch is six commits ahead of `main`.

### Implemented

- Five interactive donation scenarios.
- Donation creation through a server action and Prisma transaction.
- Structured donation tags containing service, charity, campaign, merchant, point, amount, timestamp, and schema version information.
- Merchant receipt previews and printable receipts.
- Individual donation tracking pages.
- Merchant, campaign, and charity overview/profile pages.
- Better Auth integration with email/password and phone-number OTP support.
- Domain models for acknowledgements, remittances, settlements, bank reconciliation, and donor tracking.
- Process-local cron scheduling and bank-transfer simulation code.
- Audit report pages for acknowledgement, remittance, settlement, and payment records.

### Incomplete or Broken

- The production build does not currently pass.
- `repositories/donation.ts` contains an unfinished declaration at line 80.
- The `components/donations` to `components/donation` rename is incomplete.
- Deleted authentication components are still imported by navigation and follow controls.
- Some files still import enums and types from `@prisma/client` instead of the generated client in `database/resources`.
- Several reporting and timeline queries still use fields from the previous Prisma schema.
- `system/scheduling/trustees.ts` references an undefined transaction variable.
- `app/(service)/donations/page.tsx` is an empty tracking-list shell.
- `/account` is a placeholder; menu links to `/ledger` and `/profile` do not have routes.
- `database/migrations/` is empty. The schema is valid, but migration history was removed during the refactor.
- The files under `tests/` are database-mutating scripts, not a configured automated test suite.
- The `lint` package script still calls `next lint`, which is not supported by the installed Next.js version.

See [Resume Work](#resume-work) for the recommended repair order.

## Product Flow

The main donor journey is:

1. Select or open a merchant demo.
2. Submit a donation from the simulated checkout.
3. Validate that the selected point belongs to the merchant partnership.
4. Ensure that the partnership has an open acknowledgement.
5. Create the donation and its audit tag in one database transaction.
6. Redirect to a merchant-specific receipt containing the tracking tag.
7. Open `/donations/[tag]` to follow acknowledgement, remittance, settlement, and release progress.
8. Optionally register a phone number and follow the donation through WhatsApp notifications.

Amounts are stored as integer minor units. For example, `100` represents RM1.00.

## Demo Journeys

The demo configuration is defined in `components/demo/index.ts`.

| Route | Scenario | Seeded merchant | Donation amount |
| --- | --- | --- | ---: |
| `/mcgyver` | Over-the-counter checkout donation | Mcgyver | RM0.08, RM1.00, or RM5.00 |
| `/besco` | Cause-marketing purchase | Verdant Water | RM0.08 currently submitted |
| `/melodies` | Online charity gala | Melodies For Meals | RM75.00 |
| `/airmalaysia` | Membership-points donation | AirMalaysia | RM7.71 |
| `/chris` | Casual fundraiser with delayed remittance | Chris | RM25.00 |

Each journey redirects to `/<demo>/receipt/[tag]` after donation creation and provides a print view at `/<demo>/print/[tag]`.

The demo array hardcodes partnership and point IDs `1` through `5`. The seed must therefore run against an empty database in its current form.

The Besco demo configuration declares `100` (RM1.00), but its checkout button currently submits `8` (RM0.08). Resolve that mismatch when resuming the demo refactor.

## Routes

### Public and Demo Routes

| Route | Purpose |
| --- | --- |
| `/` | Demo selector and product walkthrough |
| `/<demo>` | Simulated merchant checkout |
| `/<demo>/receipt/[tag]` | Merchant-specific donation receipt preview |
| `/<demo>/print/[tag]` | Printable receipt |
| `/donations/[tag]` | Donor-facing tracking page |
| `/track/[id]` | Redirect a numeric tracking record to its donation tag |
| `/campaigns` and `/campaigns/[campaign]` | Campaign discovery and details |
| `/charities` and `/charities/[charity]` | Charity discovery and details |
| `/merchants` and `/merchants/[merchant]` | Merchant discovery and details |
| `/activate` and `/activate/otp` | Phone-number OTP activation |
| `/api/auth/[...all]` | Better Auth handler |

### Audit Report Routes

| Route | Report |
| --- | --- |
| `/ack/[report]` | Acknowledgement report |
| `/rem/[report]` | Remittance request |
| `/rmd/[report]` | Remittance reminder |
| `/rrc/[report]` | Remittance receipt |
| `/adv/[report]` | Settlement advice |
| `/prc/[report]` | Payment receipt |
| `/sch/[report]` | Settlement report |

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

| Directory | Responsibility |
| --- | --- |
| `app/` | Next.js App Router pages, layouts, route handlers, and server actions |
| `components/` | Demo, tracking, report, authentication, and shared UI |
| `domain/` | Domain errors, validation, and workflow invariants |
| `repositories/` | Focused Prisma reads and writes |
| `services/` | Donation, collection, remittance, settlement, reporting, and notification workflows |
| `system/` | Scheduling, simulation, environment guards, and telemetry |
| `database/models/` | Split Prisma schema |
| `database/resources/` | Generated Prisma client committed to the repository |
| `database/seed.ts` | Demo organizations, campaigns, merchants, points, and partnerships |
| `simulation/` | Older manual donation-generation scripts |
| `tests/` | Older executable integration scripts; not an automated test suite yet |

### Service Layers

The repository currently contains two generations of service code:

- Newer workflow modules live under `services/collection`, `services/delivery`, `services/banking`, `services/notification`, and `system/`.
- Older report and lifecycle implementations remain in files such as `services/acknowledgment.ts`, `services/remittance.ts`, and `services/settlement.ts`.

These layers overlap. Consolidating them is part of the unfinished refactor.

## Data Model

The Prisma schema uses PostgreSQL and is split across `database/models/*.prisma`.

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

## Local Setup

### Requirements

- Node.js 22.12 or newer
- pnpm
- PostgreSQL

The installed Prisma client supports Node `^20.19`, `^22.12`, or `>=24`. Node 22.12+ is the simplest shared baseline with Next.js.

### Environment

Create a local `.env` file. Environment files are intentionally ignored by Git.

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
BETTER_AUTH_SECRET="generate-a-long-random-secret"

NEXT_PUBLIC_HOME_URL="http://localhost:3000"
NEXT_PUBLIC_DEMO_URL="http://localhost:3000"

# Required for phone OTP and WhatsApp notifications
WHATSAPP_PHONE_NUMBER_ID=""
WHATSAPP_SYSTEM_USER_ACCESS_TOKEN=""
```

`DATABASE_URL` must use PostgreSQL. Do not rely on the MySQL fallback currently left in `prisma.config.ts`.

### Install and Prepare a Fresh Demo Database

```bash
pnpm install
pnpm exec prisma validate
pnpm exec prisma generate
pnpm exec prisma db push
pnpm exec prisma db seed
```

Important:

- There are currently no migration files, so `prisma db push` is only a temporary development setup.
- The seed uses `create` operations and hardcoded ID assumptions. Run it only against a new, disposable database.
- The application scheduler queries seeded merchants and the trustee account during startup.

### Start Development

```bash
pnpm dev
```

Open `http://localhost:3000`.

The scheduler is loaded from `instrumentation.ts` and runs inside the Node.js application process. A persistent process is therefore required for scheduled work; a serverless deployment alone will not provide reliable cron execution.

## Commands

| Command | Purpose | Current status |
| --- | --- | --- |
| `pnpm dev` | Start the Next.js development server | Requires a prepared database; route compilation may hit refactor errors |
| `pnpm build` | Create the production build with Turbopack | Fails with a Turbopack internal error before compilation completes |
| `pnpm exec next build --webpack` | Build with webpack to expose source errors | Fails on incomplete component/auth renames |
| `pnpm exec tsc --noEmit` | Type-check the repository | Stops at the unfinished declaration in `repositories/donation.ts` |
| `pnpm exec prisma validate` | Validate the split Prisma schema | Passes |
| `pnpm lint` | Run linting | Broken because the script calls removed `next lint` behavior |

There is no `test` script or test-runner configuration at present.

## Resume Work

Recommended order for continuing the refactor:

1. Remove or complete the stray `export async function groupDonations` declaration in `repositories/donation.ts`.
2. Finish the singular `components/donation` migration and update every remaining `components/donations` import.
3. Rebuild or replace the deleted authentication dialog/context imports used by navigation and follow controls.
4. Regenerate the Prisma client and replace remaining `@prisma/client` imports with `database/resources` imports.
5. Align reporting, timeline, remittance, and settlement queries with the current Prisma field names.
6. Fix trustee scheduling, including the undefined transaction passed to `issueCharitySettlements`.
7. Create a baseline PostgreSQL migration and make the seed repeatable or remove its hardcoded ID dependency.
8. Reconcile the Besco checkout amount with its demo configuration.
9. Restore the followed-donations page and decide whether `/ledger`, `/profile`, and `/account` remain in scope.
10. Replace `next lint` with an ESLint command and add scripts for type-checking and tests.
11. Convert the database-mutating files in `tests/` into isolated tests with setup, teardown, and a disposable test database.
12. Run `prisma validate`, type-checking, linting, tests, and both development and production smoke checks.

## Deployment Notes

No production deployment target is configured.

Before deployment:

- move scheduled workflows to a durable worker or external cron system, or deploy the app as a persistent Node process;
- create and apply real PostgreSQL migrations;
- use managed secrets for database, Better Auth, and WhatsApp credentials;
- prevent simulation jobs from running in production unless explicitly enabled;
- add structured logging and monitoring around scheduled financial workflows; and
- establish automated tests for donation tagging, acknowledgement rotation, reconciliation, and settlement transitions.
