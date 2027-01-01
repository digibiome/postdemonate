# Contributing

This guide is for engineers and coding agents making changes to the Postdonate demo. Read [Product Status](docs/product-status.md) and [Architecture](docs/architecture.md) before changing unfamiliar behavior. Agents must also follow `AGENTS.md`.

## First Change

1. Update local `main` from `origin/main`.
2. Create a focused branch: `claude/<short-topic>` for agent work, or a short topic name for human work.
3. Follow the [local setup](docs/local-development.md) and confirm the application opens.
4. Locate the route under `app/`, then follow its imports into components, actions, services, and domain rules.
5. Make one reviewable behavioral change. Avoid unrelated formatting, renames, or cleanup.
6. Add or update the closest test for the behavior.
7. Run the applicable checks below and record the results in the pull request.

Do not use the separate `donaidsystem/demo` repository as an implementation base. It is a legacy demo.

## Ownership Boundaries

| Area                   | Primary location                           | Responsibility                                                                   |
| ---------------------- | ------------------------------------------ | -------------------------------------------------------------------------------- |
| Routes and actions     | `app/`, `actions/`                         | Request parsing, navigation, form actions and the error text they show           |
| User interface         | `components/`                              | Rendered behavior, interaction, accessibility, presentation helpers              |
| Domain rules           | `domain/`                                  | Rules without a database: validation, statuses, error codes, deterministic tags  |
| Shared helpers         | `libraries/`                               | Sign-in, Prisma client, money, dates, fonts, email and push clients              |
| Data access            | `services/<feature>/`                      | Queries beside the workflow that uses them. `repositories/` holds older ones     |
| Application workflows  | `services/`                                | Collection, tracking, account, reporting, and financial orchestration            |
| Runtime infrastructure | `system/`                                  | Scheduling, staff controls, simulation, settings, guards, retries, and telemetry |
| Durable workflows      | `workflows/`                               | Temporary: the former path of the scheduler, now in `system/scheduling/alarm/`   |
| Database               | `database/models/`, `database/migrations/` | Prisma source models and applied migration history                               |
| Tests                  | `tests/integration/`, `tests/e2e/`         | Domain, Postgres and workflow integration, and browser behavior                  |

ESLint checks which folder may import from which. See [Import Rules](docs/architecture.md#import-rules) and [Where Code Goes](docs/architecture.md#where-code-goes).

Keep non-JSX helpers in `.ts`; use `.tsx` only for modules that contain JSX.

## Validation Gates

Always run:

```bash
pnpm format:check
pnpm docs:check
pnpm typecheck
pnpm lint
pnpm check:unused
pnpm test
```

`pnpm format` fixes formatting.

Also run:

- `pnpm build`, then `pnpm check:actions`, for application, dependency, configuration, or build changes.
- `pnpm run test:e2e` for rendered donor journeys or navigation changes.
- `pnpm build`, then `pnpm test:e2e:production`, for anything that could behave differently in a production build.
- `pnpm exec prisma validate` and `pnpm run db:generate` for Prisma model changes.
- `pnpm build` and a Vercel preview deployment for `vercel.json`, workflow, or deployment changes.

See [Testing and CI](docs/testing.md) for test ownership. A failing baseline must be identified with evidence; do not silently classify a new failure as existing noise.

## Database Changes

Never edit an applied migration. A Prisma schema change is complete only when all of these are done:

1. Update the split models under `database/models/*.prisma`.
2. Add the next numbered migration directory under `database/migrations/` (`<number>_<name>/migration.sql`).
3. Run `pnpm run db:generate` and commit the generated client under `database/resources/`.
4. Run `pnpm run db:migrate` against your local database.
5. Verify the new table or column directly with `psql "$DATABASE_URL"`.
6. Add or update tests.

Disposable integration-test databases do not replace local migration verification. Production migrations run only during an explicitly authorized Vercel production deployment.

Amounts are integer minor units: `100` means RM1.00.

## Colors and Dark Mode

Dark mode follows the device setting. Use the colors named by purpose in `app/globals.css`, such as `bg-page`, `bg-panel`, `text-ink`, `border-line` and `text-brand`, because they switch by themselves. Use a `dark:` class only for a one-off. A new root layout must also export `viewport` from `@/libraries/viewport`.

## Scheduled and Financial Workflows

- Preserve idempotency and retry safety: concurrent or repeated delivery must not duplicate financial results.
- Keep reconciliation scoped to the intended bank account.
- Calendar-overdue status changes belong to overdue pipelines, not ordinary reconciliation.
- Back each financial invariant with an observable acceptance criterion and a test.

Read [Scheduling](docs/scheduling.md) before changing alarm, Workflow, simulation, or reconciliation ordering.

## Pull Requests

- Keep one correctness concern or capability per pull request.
- Use an imperative, scoped commit subject and explain why the change is needed.
- Link the canonical GitHub issue and use `Closes #<issue>` only when the pull request satisfies the entire issue.
- Lead the description with the user problem or correctness gap.
- Include acceptance criteria, behavior changes, database impact, test evidence, risks, rollback, and out-of-scope follow-ups.
- Never rewrite or force-push shared history.

Suggested pull request body:

```markdown
## Summary

## Motivation

Closes #

## Changes

## Database and migrations

## Acceptance criteria

- [ ]

## Test evidence

## Risks and rollback

## Out of scope
```

Roadmap priority and milestone changes follow the [Roadmap Guide](docs/roadmap.md); implementation activity alone does not authorize changing them.
