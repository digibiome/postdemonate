# Architecture

## Request and Workflow Shape

```text
Merchant demo
    -> server action
    -> domain verification
    -> service workflow
    -> repository / Prisma transaction
    -> Postgres (Neon)
    -> receipt and donor tracking

Postgres schedules
    -> donationScheduler workflow run per due minute (sleeps until it)
    -> one donationJob workflow run per due job
    -> idempotent service and repository writes
    -> audit reports, tracking updates, and notifications
```

The donor request path is synchronous through donation creation and receipt navigation. Financial progression is asynchronous and retryable. See [Scheduling](scheduling.md) for dispatch, persistence, and ordering.

## Module Ownership

| Directory              | Responsibility                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `app/`                 | Next.js pages, layouts, route handlers, and server-rendered route composition        |
| `actions/`             | Validated server-action request boundaries                                           |
| `components/`          | Demo, tracking, report, authentication, profile, and shared UI                       |
| `domain/`              | Errors, validation, workflow invariants, and deterministic tag helpers               |
| `libraries/`           | Authentication, Prisma construction, formatting, time, text, and web push clients    |
| `repositories/`        | Focused Prisma reads and writes                                                      |
| `services/`            | Account, donation, collection, delivery, banking, reporting, and tracking workflows  |
| `system/`              | Scheduling, simulation, environment settings, runtime guards, retries, and telemetry |
| `workflows/`           | Workflow SDK entry points: the scheduler chain and the per-job workflow              |
| `system/simulation/`   | Deterministic merchant-credit and trustee-debit simulation                           |
| `database/models/`     | Split Prisma schema source                                                           |
| `database/migrations/` | Numbered Prisma migration history                                                    |
| `database/resources/`  | Generated and committed Prisma client                                                |
| `database/seed.ts`     | Source representation of demo organizations, campaigns, merchants, and partnerships  |
| `tests/integration/`   | Pure domain tests and Postgres and workflow integration tests                        |
| `tests/e2e/`           | Playwright browser journeys                                                          |

Routes should remain thin. Domain decisions belong in `domain/` or focused services, database access in repositories or service transactions, and rendered presentation behavior in components.

Anyone can call a function exported from a `'use server'` file, so only `handle…` actions belong in one, and each checks its input and who is calling. Files that only read data start with `import 'server-only'`, which fails the build when browser code imports them. `pnpm check:actions` lists the callable functions after a build and fails on anything else.

Read environment settings through `system/settings.ts`, which checks them.

## Data Model

The Prisma schema targets Postgres and is split across `database/models/*.prisma`. The app uses one process-wide Prisma client over `@prisma/adapter-pg`, connecting with `DATABASE_URL` (Neon's pooled host in deployments).

```text
Service
  -> Partnership
      -> Merchant -> Site -> Point
      -> Campaign -> Charity
      -> Donation
          -> Acknowledgement -> Remittance
          -> Settlement -> PaymentSchedule
          -> Tracking

BankAccount
  -> Credit / Debit
      -> Reconciliation
```

Bank credits are matched to merchant remittances. Eligible remitted donations are grouped by charity into settlement advices under one trustee payment schedule. Simulated bank debits are matched to those advices before donations are released.

Prisma models and numbered SQL migrations are authoritative. Update this overview only when ownership or major relationships change.
