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
    -> the due jobs, one after another
    -> idempotent service and repository writes
    -> audit reports, tracking updates, and notifications
```

The donor request path is synchronous through donation creation and receipt navigation. Financial progression is asynchronous and retryable. See [Scheduling](scheduling.md) for persistence, retries, and ordering.

## Module Ownership

| Directory              | Responsibility                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| `app/`                 | Next.js pages, layouts, route handlers, and server-rendered route composition            |
| `actions/`             | Every form action: it checks the request and chooses the text people see                 |
| `components/`          | Demo, tracking, report, authentication, profile, and shared UI                           |
| `domain/`              | Rules that need no database: error codes, validation, statuses, and tag helpers          |
| `libraries/`           | Sign-in, Prisma construction, money, time, fonts, and email and web push clients         |
| `repositories/`        | Older Prisma reads and writes that several features share. Add no new ones               |
| `services/`            | Account, donation, collection, delivery, banking, reporting, and tracking workflows      |
| `system/`              | Scheduling, staff controls, simulation, settings, runtime guards, retries, and telemetry |
| `workflows/`           | Temporary: the scheduler's former path, until the live chain has moved to `system/`      |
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

`eslint-suppressions.json` would list files that may break a rule. It is empty, and CI fails when an exception is added.

### Where Code Goes

| What                                           | Where                                                                                   |
| ---------------------------------------------- | --------------------------------------------------------------------------------------- |
| A rule that needs no database                  | `domain/`                                                                               |
| A query                                        | `services/<feature>/`, beside the workflow that uses it. For jobs themselves, `system/` |
| A check of stored records                      | `services/<feature>/verification.ts`. A `verify…` function only reads, and throws       |
| A form action                                  | `actions/<feature>/`, with a name that starts with `handle…`                            |
| The text of an error that a person sees        | `actions/`, beside the form                                                             |
| A helper that knows nothing about this product | `libraries/`                                                                            |

`repositories/` holds queries from before this rule. Add none there. When a change touches one that a single feature uses, move it beside that feature.

A function that runs queries takes the client, so that it can be part of a transaction and be tested. If only workflows call it, the client comes first and is required. If pages or actions call it, the client comes last and defaults to the shared one. Do not write a second function for either case.

Routes should remain thin, and rendered presentation behavior belongs in components.

Anyone can call a function exported from a `'use server'` file, so only `handle…` actions belong in one, and each checks its input and who is calling. Files that only read data start with `import 'server-only'`, which fails the build when browser code imports them. `pnpm check:actions` lists the callable functions after a build and fails on anything else.

Read environment settings through `system/settings.ts`, which checks them.

### Errors, Answers and Logs

| Raise                     | When                                                                                                       |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `DomainError` with a code | A rule refused the request. `describeRefusal` in `actions/errors.ts` turns the code into text for the form |
| `SystemError`             | A setting is wrong, or an outside service failed                                                           |
| `ManualJobError`          | Staff asked for a job that cannot run. Staff see its message as it is                                      |
| `Error`                   | Stored records contradict each other, or the code is wrong                                                 |

Every form action returns an `ActionResult` from `actions/result.ts`: `ok: true` with data, or `ok: false` with a code, a message and the fields to correct.

Server code logs through `log` in `system/telemetry`, and lint refuses `console`. Each event is one line of JSON with `level`, `message` and its details. Use the same names for the same things, such as `jobId`, `donationTag` and `acknowledgementTag`, so that one search finds everything about one of them. `log` takes out email addresses, passwords and notification addresses, but leave them out yourself too.

`retry` in `system/retry.ts` waits a little between tries, and stops at once for a refusal, a wrong setting or a wrong query.

## Saving Changes to Money Records

A function that writes money records is one of two kinds, and the client it takes says which.

| Client                 | Meaning                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `tx: Transaction`      | All or nothing. Its writes only make sense together, so the caller must open a transaction            |
| `client: PrismaClient` | Opens its own transactions, or is safe to repeat, or both                                             |
| `client: Database`     | Takes either. It reads, or every write in it is safe to repeat or belongs to the caller's transaction |

TypeScript refuses a plain client where a `Transaction` is needed. `inTransaction` in `libraries/prisma` opens one.

**Use a transaction** when stopping halfway would leave records that contradict each other, and the next attempt could not tell. Opening and closing a merchant's periods (`ensureOpenAcknowledgement`, `ensureOpenRemittance`), recording a donation, issuing a remittance, issuing settlements, and recording the payments of a reconciliation work this way.

**Rely on safe repeats** when the work follows a stored plan, and doing a step again changes nothing. Overdue notices, simulated payments, and the other steps of a reconciliation work this way: tags are fixed by the plan, a record that exists is kept, and each step checks the result against the plan. A whole job is never one transaction, because it has to continue after a stop.

**To stop two runs colliding**, lock the row they compete for before reading what to do. Always lock in this order, so that no two runs wait for each other: scheduled job, merchant, bank account, remittance, acknowledgement.

- `lockMerchant` makes opening, closing and issuing take turns for one merchant.
- `recordPayments` makes the reconciliations of one bank account take turns. It refuses a plan that was made before another one changed the account.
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
