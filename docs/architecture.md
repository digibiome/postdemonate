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

| Directory              | Responsibility                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| `app/`                 | Next.js pages, layouts, route handlers, and server-rendered route composition            |
| `actions/`             | Validated server-action request boundaries                                               |
| `components/`          | Demo, tracking, report, authentication, profile, and shared UI                           |
| `domain/`              | Errors, validation, workflow invariants, and deterministic tag helpers                   |
| `libraries/`           | Sign-in, Prisma construction, money, time, fonts, and email and web push clients         |
| `repositories/`        | Focused Prisma reads and writes                                                          |
| `services/`            | Account, donation, collection, delivery, banking, reporting, and tracking workflows      |
| `system/`              | Scheduling, staff controls, simulation, settings, runtime guards, retries, and telemetry |
| `workflows/`           | Workflow SDK entry points: the scheduler chain and the per-job workflow                  |
| `system/simulation/`   | Deterministic merchant-credit and trustee-debit simulation                               |
| `database/models/`     | Split Prisma schema source                                                               |
| `database/migrations/` | Numbered Prisma migration history                                                        |
| `database/resources/`  | Generated and committed Prisma client                                                    |
| `database/seed.ts`     | Source representation of demo organizations, campaigns, merchants, and partnerships      |
| `tests/integration/`   | Pure domain tests and Postgres and workflow integration tests                            |
| `tests/e2e/`           | Playwright browser journeys                                                              |

### Import Rules

`pnpm lint` checks these rules, which live in `eslint.config.mjs`. Any file may import from its own folder.

| Folder          | May import from                                                                   |
| --------------- | --------------------------------------------------------------------------------- |
| `app/`          | `actions/`, `components/`, `services/`, `domain/`, `libraries/`, `system/`        |
| `actions/`      | `services/`, `domain/`, `libraries/`, `system/`                                   |
| `components/`   | `actions/`, `services/`, `domain/`, `libraries/`                                  |
| `workflows/`    | `services/`, `domain/`, `libraries/`, `system/`, the database                     |
| `system/`       | `workflows/`, `services/`, `repositories/`, `domain/`, `libraries/`, the database |
| `services/`     | `repositories/`, `domain/`, `libraries/`, system helpers, the database            |
| `repositories/` | `domain/`, `libraries/`, system helpers, the database                             |
| `libraries/`    | `domain/`, system helpers, the database                                           |
| `domain/`       | `libraries/`                                                                      |

- **The database** means `database/` and `libraries/prisma`. Every folder may use the generated enums in `database/resources/enums.ts`.
- **System helpers** are the parts of `system/` that do not run jobs: `delivery`, `errors`, `guards`, `retry`, `settings` and `telemetry`.
- Importing only a type counts too.
- Files may not import each other in a circle. Circles made only of `import type` are allowed, because they disappear when the code is built.

`eslint-suppressions.json` lists the files that broke a rule when the rules were added. The list may only get shorter: CI fails when an exception is added, and lint fails when one is no longer needed. After fixing one, run `pnpm lint --prune-suppressions` and commit the file.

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
