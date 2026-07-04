# Architecture

## Request and Workflow Shape

```text
Merchant demo
    -> server action
    -> domain verification
    -> service workflow
    -> repository / Prisma transaction
    -> D1
    -> receipt and donor tracking

D1 schedules
    -> DonationScheduler Durable Object alarm
    -> one DonationJobWorkflow per due job
    -> idempotent service and repository writes
    -> audit reports, tracking updates, and notifications
```

The donor request path is synchronous through donation creation and receipt navigation. Financial progression is asynchronous and retryable. See [Scheduling](scheduling.md) for dispatch, persistence, and ordering.

## Module Ownership

| Directory              | Responsibility                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------- |
| `app/`                 | Next.js pages, layouts, route handlers, and server-rendered route composition       |
| `actions/`             | Validated server-action request boundaries                                          |
| `components/`          | Demo, tracking, report, authentication, profile, and shared UI                      |
| `domain/`              | Errors, validation, workflow invariants, and deterministic tag helpers              |
| `libraries/`           | Authentication, Prisma construction, formatting, time, text, and WhatsApp clients   |
| `repositories/`        | Focused Prisma reads and writes                                                     |
| `services/`            | Account, donation, collection, delivery, banking, reporting, and tracking workflows |
| `system/`              | Scheduling, simulation, runtime guards, retries, and telemetry                      |
| `system/simulation/`   | Deterministic merchant-credit and trustee-debit simulation                          |
| `database/models/`     | Split Prisma schema source                                                          |
| `database/migrations/` | Numbered D1 migration history                                                       |
| `database/resources/`  | Generated and committed Prisma client                                               |
| `database/seed.ts`     | Source representation of demo organizations, campaigns, merchants, and partnerships |
| `tests/workers/`       | Pure domain and isolated Workerd integration tests                                  |
| `tests/e2e/`           | Playwright browser journeys                                                         |

Routes should remain thin. Domain decisions belong in `domain/` or focused services, database access in repositories or service transactions, and rendered presentation behavior in components.

## Data Model

The Prisma schema uses SQLite semantics for Cloudflare D1 and is split across `database/models/*.prisma`. Application requests construct Prisma from the `DB` D1 binding; `DATABASE_URL` is not used at runtime.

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
