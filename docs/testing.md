# Testing and CI

## Local Confidence Checks

```bash
pnpm docs:check
pnpm exec prisma validate
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Run only the checks proportionate to the change while iterating, then run every applicable gate before opening a pull request. Do not copy passing test totals or bundle sizes into documentation; use current command and CI output.

## Pure Tests

These files run without Workerd:

| Test file                                       | Ownership                                                               |
| ----------------------------------------------- | ----------------------------------------------------------------------- |
| `tests/workers/activation-intent.test.ts`       | Redirect/follow intent validation, phone-change input, and OTP cooldown |
| `tests/workers/tracking-presentation.test.ts`   | Status roles, timeline transitions, report links, and expansion         |
| `tests/workers/reconciliation-matching.test.ts` | Partial, excessive, completed credit and debit matching                 |
| `tests/workers/reconciliation-retry.test.ts`    | Match-attempt increments, retry limits, and terminal entries            |

They remain under `tests/workers/` because they share the primary Vitest configuration and domain area, not because they start a Worker.

## Workerd and D1 Integration Tests

Each integration file starts a disposable Workerd runtime, applies every D1 migration to an isolated database, and uses local D1, Durable Object, or Workflow bindings. The files run serially to avoid runtime contention.

| Test file                              | Ownership                                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| `tests/workers/donation.test.ts`       | Seeded journeys, donation creation, acknowledgement links, and invalid point combinations |
| `tests/workers/tracking.test.ts`       | Following, profiles, preferences, phone guards, tracking, and account deletion            |
| `tests/workers/scheduled-jobs.test.ts` | Scheduled jobs, retry safety, orchestration, reconciliation, and donation release         |
| `tests/workers/ledger.test.ts`         | Ledger entry count, ordering, pagination, and bounds                                      |

The scheduled-jobs suite includes production orchestration boundaries: direct Workflow binding execution and Durable Object alarm discovery and dispatch.

## Browser Tests

Playwright starts `pnpm dev` against persistent local D1:

```bash
pnpm run db:migrate:local
pnpm run test:e2e
```

The Chromium journey creates a McGyver donation, verifies receipt and tracking, opens the acknowledgement report, and confirms that activation preserves follow intent. Provider-backed OTP delivery is excluded from CI.

Browser tests should cover rendered journeys and navigation. Retry safety and reconciliation invariants belong in pure or Workerd tests.

## Continuous Integration

`.github/workflows/ci.yml` runs on pull requests and pushes to `main`.

The validation job checks:

- documentation formatting and repository-local links;
- Prisma validation and generated-client consistency;
- type-checking and lint;
- pure and Workerd tests;
- Next.js and OpenNext builds; and
- a Wrangler deployment dry run.

The browser job installs Chromium, applies all migrations to local D1, runs Playwright, and retains its HTML report as an artifact.
