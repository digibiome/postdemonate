# Pull Request Guide

Reusable guidance for agents opening pull requests in this repository. The
bank-reconciliation hardening plan that previously lived here is complete — all
of its PRs are merged on `main` — so this file now holds only the best practices
and the reusable template.

---

## PR best practices for agents

### Scope and sizing

- One correctness concern or capability per PR. Keep each PR independently
  reviewable and, where possible, independently revertable.
- Split large work into a dependency-ordered stack instead of one broad diff.
  State which earlier PRs must merge first and call out the intended merge order.
- Keep unrelated changes (formatting, renames, drive-by cleanups) out of a
  behavioral PR. If a rename is unavoidable, isolate it in its own commit or PR.

### Branches and commits

- Branch from `main`. Follow the repo convention `cursor/<short-topic>-<hash>`.
- Use imperative, scoped commit subjects (e.g. "Scope bank reconciliation to
  trustee bank account"). Explain the *why*, not just the *what*, in the body.
- Never rewrite or force-push shared history, and never edit an already-applied
  migration.

### Verify before opening the PR

Run every gate that applies to the change and record the results in the PR body:

- `pnpm typecheck` — always.
- `pnpm test` — primary local Worker integration suite; `pnpm run test:workers`
  for the full D1 suite.
- `pnpm exec prisma validate` — whenever the split Prisma schema changed.
- `pnpm run db:generate` — when models change; commit the regenerated client
  under `database/resources/`.
- `pnpm run cf-typegen` — when Cloudflare bindings change.
- `pnpm build` — for build-affecting changes.
- `pnpm lint` is currently unbounded (it scans generated output); at minimum do
  not introduce new errors or warnings on application paths.

### Database and generated artifacts

- Add a new numbered migration (`database/migrations/000N_*.sql`); never modify
  one that has already shipped.
- Update the split models under `database/models/*.prisma` and `database/seed.ts`
  together so schema, client, and seed stay consistent.
- Amounts are stored as integer minor units (`100` = RM1.00) — preserve this.

### Correctness and the financial workflow

- Preserve idempotency and retry-safety for scheduled jobs, simulation, and
  reconciliation; concurrent or repeated delivery must stay safe.
- Keep reconciliation scoped per bank account — do not reintroduce global
  `getEntries` / `getAdvices` queries.
- Do not let reconciliation set calendar-overdue statuses; that belongs to the
  overdue pipelines.
- Express each invariant as an acceptance-criteria checkbox and back it with a
  test rather than a manual check.

### PR description quality

- Lead with the correctness gap or user problem the PR closes.
- List concrete, observable acceptance criteria as checkboxes.
- Document risks, blast radius, out-of-scope items, and follow-ups.
- Link the audit finding or issue that motivated the change, and note any PR
  dependencies and required merge order.

---

## PR template snippet (reuse per PR)

```markdown
## Summary
<!-- One sentence: the correctness gap or capability this PR closes. -->

## Motivation
<!-- The user problem or audit finding that prompted this. Link it: #N. -->

## Depends on / merge order
<!-- Earlier PRs that must merge first, or "none". Note if this is part of a stack. -->

## Changes
- <!-- Behavioral changes, grouped by area. -->

## Database & migrations
<!-- New numbered migration(s), model + seed changes, or "none".
     Regenerated Prisma client committed? yes / no / n/a. -->

## Acceptance criteria
- [ ] <!-- Observable invariant this PR guarantees, each backed by a test. -->
- [ ] <!-- One box per correctness guarantee. -->

## Test plan
- [ ] `pnpm typecheck`
- [ ] `pnpm test`
- [ ] `pnpm exec prisma validate`  <!-- if the schema changed -->
- [ ] `pnpm build`  <!-- if build-affecting -->
- [ ] New test: <!-- case + file, e.g. tests/workers/scheduled-jobs.test.ts -->

## Risks & rollback
<!-- Behavior changes reviewers should verify, blast radius, and how to revert safely. -->

## Out of scope / follow-ups
- <!-- Deferred work, future PRs (#…), or known limitations. -->
```
