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

## Saving Changes to Money Records

A function that writes money records is one of two kinds, and its first parameter says which.

| First parameter        | Meaning                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `tx: Transaction`      | All or nothing. Its writes only make sense together, so the caller must open a transaction            |
| `client: PrismaClient` | Opens its own transactions, or is safe to repeat, or both                                             |
| `client: Database`     | Takes either. It reads, or every write in it is safe to repeat or belongs to the caller's transaction |

TypeScript refuses a plain client where a `Transaction` is needed. `inTransaction` in `libraries/prisma` opens one.

**Use a transaction** when stopping halfway would leave records that contradict each other, and the next attempt could not tell. Opening and closing a merchant's periods (`ensureOpenAcknowledgement`, `ensureOpenRemittance`), recording a donation, and issuing a remittance work this way.

**Rely on safe repeats** when the work follows a stored plan, and doing a step again changes nothing. Settlement issuance, reconciliation, overdue notices, and simulated payments work this way: tags are fixed by the plan, a record that exists is kept, and each step checks the result against the plan. A whole job is never one transaction, because it has to continue after a stop.

**To stop two runs colliding**, lock the row they compete for before reading what to do. Always lock in this order, so that no two runs wait for each other: scheduled job, merchant, remittance, acknowledgement.

- `lockMerchant` makes opening, closing and issuing take turns for one merchant.
- `holdOpenPeriod` keeps a period open while a donation is recorded. Many donations can hold it at once.

Keep transactions short, and never send an email or notification inside one. Each occupies a connection, and Neon limits those.

## Money In and Money Out

Merchants pay remittances to the trustee, and the trustee pays settlements to charities. Matching payments, updating what is owed, and marking what is late work the same in both directions, so each is written once in `services/banking/`. `sides.ts` describes the two directions, `incoming` and `outgoing`, and holds everything in which they differ:

|                      | Incoming                                      | Outgoing                                    |
| -------------------- | --------------------------------------------- | ------------------------------------------- |
| Payment and advice   | Credit pays a remittance (`REM-`)             | Debit pays a settlement (`ADV-`)            |
| Paid in full         | `RECEIVED`, and its donations `REMITTED`      | `RELEASED`, and its donations `RELEASED`    |
| Late                 | `DELAYED`, and its unpaid donations `DELAYED` | `PENDING`, and its scheduled ones `PENDING` |
| Who is checked       | One merchant's remittances                    | All settlements of one trustee account      |
| Notice               | `RemittanceSupplementary` (`RMD-`)            | `SettlementSupplementary` (`SMD-`)          |
| Link from a donation | Through its acknowledgement                   | Direct                                      |

Put a new difference in `sides.ts`, not in an `if` in the shared code.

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
