# Split-to-PRs: Bank Reconciliation Hardening

Seven PRs in dependency order. Each is independently reviewable; later PRs assume earlier ones are merged unless noted.

---

## Dependency graph

```mermaid
flowchart LR
  PR1[PR1 Account scoping] --> PR2[PR2 Overpayment guards]
  PR1 --> PR3[PR3 Match retry + MANUAL stub]
  PR1 --> PR4[PR4 Touched-advice updates]
  PR1 --> PR5[PR5 Reconciliation serialization]
  PR1 --> PR6[PR6 Pipeline ordering]
  PR6 --> PR7[PR7 Terminal job failure]
  PR4 --> PR8[PR8 Overdue advice job]
```

| PR | Priority | Risk if deferred |
|----|----------|------------------|
| PR1 | P0 — Critical | Multi-account data corruption |
| PR2 | P0 — Critical | Silent overpayment / wrong donation status |
| PR3 | P1 — High | Premature dead letters; no MANUAL account path |
| PR4 | P1 — High | False DELAYED/PENDING without bank events |
| PR8 | P1 — High | Overdue advices never transition without dedicated job |
| PR5 | P2 — Medium | Same-account double-plan edge cases |
| PR6 | P2 — Medium | Same-minute sim/rec ordering gaps |
| PR7 | P3 — Lower | Stuck pipeline on permanent failures |

---

## PR1 — Scope reconciliation to trustee bank account

**Branch:** `cursor/reconciliation-bank-account-scoping-bed3`  
**Fixes:** Global `getEntries` / `getAdvices`, cross-account balance corruption, most of concurrent credit fights

### Problem

`creditConfig` / `debitConfig` load all unreconciled credits/debits and all open remittances/settlements globally. Reconciling account A can consume records belonging to account B.

### Plan

1. **Thread `bankAccountId` through config**
   - Change `ReconciliationConfig.getEntries` / `getAdvices` to accept `bankAccountId`.
   - Update `prepareReconciliation` to pass `plan.bankAccount.id`.

2. **Scope queries**
   - **Credits / debits:** `where: { bankAccountId, status: UNRECONCILED, … }`
   - **Settlements:** `where: { trusteeAccountId: bankAccountId, balance: { gt: 0 } }`
   - **Remittances:** merchants routed to this trustee account:
     ```typescript
     merchant: {
       partnerships: {
         some: {
           service: { trusteeships: { some: { bankAccountId } } },
         },
       },
     }
     ```

3. **Add domain helper** in `domain/verification/banking.ts`
   - `resolveTrusteeBankAccountMerchants(tx, bankAccountId)` or inline Prisma filter reused by config.

4. **Narrow verify assertions**
   - `verifyReconciledAdvices` marked-remittance/settlement counts should match scoped advices only (behavior change once scoping is correct).

5. **Require `bankAccountId` on `reconcile()`**
   - Drop optional `bankAccountId?`; throw if missing (or keep optional only in tests with explicit warning).

### Files

- `services/banking/reconciliation/config.ts`
- `services/banking/reconciliation/index.ts`
- `services/banking/reconciliation/utilities.ts`
- `services/banking/types.ts`
- `domain/verification/banking.ts`

### Tests

- New worker test: two bank accounts, credits on each, reconcile A → only A's credits move; B untouched.
- Extend `schedules every trustee account` test: reconcile `SECOND` in isolation.
- Regression: existing end-to-end donation-to-release path on primary account.

### Acceptance criteria

- [ ] `getEntries` / `getAdvices` never return rows for another `bankAccountId`.
- [ ] Closing balance uses only scoped entries.
- [ ] No open remittance/settlement outside scope gets `lastReconciliationTag` from this run.

### Risks / notes

- Merchants mapped to multiple trustee accounts remain ambiguous (`resolveMerchantTrusteeAccount` already throws). Document that remittance scoping follows the same single-account rule.
- **Blocks:** PR2, PR3, PR4, PR5, PR6 benefit from this landing first.

---

## PR2 — Reject overpayment and under-allocation at match time

**Branch:** `cursor/reconciliation-overpayment-guards-bed3`  
**Depends on:** PR1 (scoped advices)

### Problem

`matchEntriesToAdvices` subtracts `entry.amount` from advice balance with no ceiling. Overpayment → negative balance, `RECEIVED` / `RELEASED`, donations marked complete incorrectly.

### Plan

1. **Define match policy** (recommend: strict reject for v1)
   - If `entry.amount > adviceMatch.balance` at match time → treat entry as **UNMATCHED** (or new status `OVERPAYMENT` if you want reporting distinction).
   - Document: partial payments across multiple credits in one run still work (FIFO by `createdAt`).

2. **Update `matchEntriesToAdvices`**
   - Before linking: `if (entry.amount > adviceMatch.balance) { unmatchedEntries.add(entry.id); continue; }`
   - Optionally track `partialMatch` metadata in plan for audit.

3. **Add invariant in verify**
   - Assert no advice in plan has `balance < 0`.
   - Assert `RECEIVED` / `RELEASED` advices have `balance === 0`.

4. **Report surface (optional in this PR)**
   - Include unmatched-overpayment count in reconciliation header or REC report note field.

### Files

- `services/banking/reconciliation/utilities.ts`
- `services/banking/reconciliation/index.ts` (verify helpers)
- `services/banking/types.ts` (if new plan fields)

### Tests

- Credit 15_000 against remittance balance 10_000 → credit `UNMATCHED`, remittance stays `INCOMPLETE`, donations unchanged.
- Two credits 6_000 + 4_000 against balance 10_000 → `RECEIVED`.
- Mirror cases for debit/settlement side.

### Acceptance criteria

- [ ] No persisted remittance/settlement has `balance < 0`.
- [ ] Overpayment never marks donations `REMITTED` / `RELEASED`.

### Risks / notes

- Real banks sometimes send aggregate transfers covering multiple advices — out of scope; document as future "split matching" work.

---

## PR3 — Match retry limit and MANUAL reconciliation stub

**Branch:** `cursor/reconciliation-unmatched-retry-e0e1`  
**Depends on:** PR1

### Problem

Failed auto-match currently marks a bank record `UNMATCHED` on the first reconciliation run. That is too aggressive for transient issues (late advice issuance, bank detail typos). Conversely, `UNMATCHED` rows are resolved manually by ops — re-including them in scheduled reconciliation would repeat the same failure with no benefit.

### Plan

1. **Keep `getEntries` scoped to `UNRECONCILED` only**
   - Do **not** expand the query to `{ in: [UNRECONCILED, UNMATCHED] }`.
   - Document in code: `UNMATCHED` records are excluded from scheduled reconciliation because they are resolved manually; re-running auto-match would produce the same result.

2. **Retry failed matches up to 5 times**
   - Add `matchAttemptCount` on `Credit` / `Debit` (default `0`).
   - When auto-match fails, increment the counter and leave the record `UNRECONCILED` until the count reaches **5**.
   - On the 5th failed attempt, persist `UNMATCHED` for manual resolution.
   - Successful match resets `matchAttemptCount` to `0` and sets `RECONCILED` (existing path).

3. **MANUAL reconciliation stub**
   - Load `BankAccount.reconciliationType` in reconciliation prep.
   - When `reconciliationType === MANUAL`, skip `matchEntriesToAdvices` — entries stay `UNRECONCILED`, closing balance still reflects their amounts.
   - Full manual match UI remains a follow-up.

### Files

- `services/banking/reconciliation/config.ts` — retry persistence, exclusion comment
- `services/banking/reconciliation/index.ts` — plan split (`terminalUnmatched` / `retried`), MANUAL branch
- `services/banking/reconciliation/utilities.ts` — `reconciliationType` on banking context
- `domain/verification/banking.ts` — return `reconciliationType`
- `database/models/banking.prisma` — `matchAttemptCount`
- `database/migrations/0007_match_attempt_count.sql`

### Tests

- Failed match on runs 1–4 → `UNRECONCILED`, `matchAttemptCount` incremented.
- Failed match on run 5 → `UNMATCHED`.
- Successful match after retries → `RECONCILED`, `matchAttemptCount` reset.
- `MANUAL` account → no auto-match, entries stay `UNRECONCILED`.

### Acceptance criteria

- [ ] `UNMATCHED` records are **not** included in scheduled `getEntries`.
- [ ] Auto-match failures retry up to 5 reconciliation runs before `UNMATCHED`.
- [ ] `MANUAL` accounts skip auto-match; entries remain `UNRECONCILED`.
- [ ] Once `RECONCILED`, never reprocessed.

---

## PR4 — Only update advices touched in this reconciliation run

**Branch:** `cursor/reconciliation-touched-advices-only-bed3`  
**Depends on:** PR1

### Problem

Every open advice with `balance > 0` is serialized into the plan and updated each run. Cron can mark remittances `DELAYED` / settlements `PENDING` without any bank record matching.

### Plan

1. **Split advice sets in plan**
   - `credits.advices` → all scoped open advices used for matching (keep for balance math).
   - `credits.touchedAdviceTags` → tags that received at least one matched credit in this run.

2. **Narrow `updateAdvicesAndDonations`**
   - Only iterate `touchedAdviceTags` (or advices with matched entries).
   - Do **not** update `lastReconciliationTag` on untouched advices.

3. **Adjust verify**
   - `markedRemittances` count = `touchedAdviceTags.length`, not all open advices.

4. **Overdue without payment (decoupled from reconciliation)**
   - Reconciliation must **not** mark advices `DELAYED` / `PENDING` solely because `dueBy` has passed.
   - Calendar-driven overdue transitions move to **PR8** (required follow-up).

### Status model (reconciliation vs overdue job)

| Side | Open (before due) | Overdue (past due, balance > 0) | Fully paid |
|------|-------------------|----------------------------------|------------|
| Remittance / credit | `INCOMPLETE` | `DELAYED` | `RECEIVED` |
| Settlement / debit | `INCOMPLETE` | `PENDING` | `RELEASED` |
| Donation (credit path) | `ACKNOWLEDGED` / `ISSUED` | `DELAYED` | `REMITTED` |
| Donation (debit path) | `SCHEDULED` | `PENDING` | `RELEASED` |

**PR4 (this PR):** only rows in the right-hand columns that received a matched bank entry in **this** reconciliation run get updated.

**PR8 (next):** a separate scheduled job scans open advices where `dueBy < now` and `balance > 0`, and applies the overdue column **without** requiring bank activity. Donor timelines then show overdue independent of REC runs.

### Files

- `services/banking/reconciliation/index.ts`
- `services/banking/reconciliation/config.ts`
- `services/banking/types.ts`
- `verifyReconciledAdvices`

### Tests

- Open remittance past `dueBy`, no credits this run → status unchanged, `lastReconciliationTag` unchanged.
- Same remittance with matching credit → status updates.
- Settlement mirror.

### Acceptance criteria

- [ ] Untouched advices are identical before/after reconciliation.
- [ ] Donation statuses only change when their advice was touched.

### Risks / notes

- After this PR, overdue advices **will not** auto-transition until **PR8** ships. Coordinate merge order: PR4 then PR8 in the same release window if donor-facing overdue signals are required.

---

## PR8 — Overdue advice marking job

**Branch:** `cursor/scheduling-overdue-advice-marking-a3e9`  
**Depends on:** PR4

### Problem

PR4 correctly stops reconciliation from stamping `DELAYED` / `PENDING` on every open advice each cron tick. Without a replacement path, overdue remittances and settlements would stay `INCOMPLETE` / `ISSUED` / `SCHEDULED` forever even when `dueBy` has passed and no payment arrived.

The product still needs a reliable **overdue signal** decoupled from bank matching:

- **Partners / ops** must see which remittances are late inbound.
- **Trustees / charities** must see which settlements are late outbound.
- **Donor tracking** must show `DELAYED` / `PENDING` on the timeline when calendar due dates pass, not only when a REC run happens to scan open advices.

### Concepts

| Term | Meaning | Set by |
|------|---------|--------|
| **Incomplete / scheduled** | Advice is open, balance outstanding, still within `dueBy` | Issuance jobs; reconciliation may update balance on partial pay |
| **Delayed / pending (overdue)** | Advice is open, balance outstanding, `dueBy` has passed | **PR8 overdue job** (calendar only); reconciliation may also set these when a **matched partial payment** leaves balance > 0 past due |
| **Received / released** | Advice fully paid (`balance === 0`) | Reconciliation after matched bank entries |

Reconciliation answers: *"What bank money moved, and which advices did it satisfy?"*  
The overdue job answers: *"Which open advices are now past due regardless of bank activity?"*

### Plan

1. **New scheduled task:** `mark-overdue-advices` (per trustee `bankAccountId`, or global scan with PR1 scoping).
2. **Remittance transitions** (scoped to trustee account via merchant partnerships):
   - `where: { balance: { gt: 0 }, dueBy: { lt: now }, status: { in: [ISSUED, INCOMPLETE] } }`
   - `update: { status: DELAYED }`
   - Linked donations (`ACKNOWLEDGED`, `ISSUED`) → `DELAYED`
3. **Settlement transitions** (scoped to `trusteeAccountId`):
   - `where: { balance: { gt: 0 }, dueBy: { lt: now }, status: { in: [SCHEDULED, INCOMPLETE] } }`
   - `update: { status: PENDING }`
   - Linked donations (`SCHEDULED`) → `PENDING`
4. **Idempotent:** re-running the job on already-overdue rows is a no-op.
5. **No `lastReconciliationTag`:** overdue marking is not a reconciliation event; use job tag or `updatedAt` for audit if needed.
6. **Cron alignment:** schedule daily (or same frequency as remittance reminders); runs independently of `reconcile-trustee`.
7. **Donor timeline:** tracking views already map `DELAYED` / `PENDING`; no reconciliation coupling required once PR8 runs.

### Files

- `system/scheduling/types.ts` — new task type
- `system/scheduling/trustees.ts` — discover overdue job per account
- `system/scheduling/jobs.ts` — prepare/execute handler
- `services/banking/overdue.ts` (new) — scoped transition logic
- `database/models/scheduling.prisma` — `ScheduledJobType` enum value if needed

### Tests

- Open remittance past `dueBy`, no credits → overdue job sets `DELAYED`; donations `DELAYED`.
- Open settlement past `dueBy`, no debits → `PENDING`; donations `PENDING`.
- Reconciliation run on same data does **not** change untouched overdue rows' `lastReconciliationTag`.
- Partial payment via reconciliation still sets `DELAYED`/`PENDING` when balance > 0 and past due (touched path from PR4).
- Second overdue job run → no duplicate updates.

### Acceptance criteria

- [ ] Overdue open advices transition on schedule without bank activity.
- [ ] Reconciliation (PR4) and overdue job (PR8) responsibilities do not overlap on untouched advices.
- [ ] Donor timelines show overdue states independent of REC runs.

### Risks / notes

- Ship **after PR4** in the same release train when overdue UX is required; PR4 alone intentionally pauses calendar-driven overdue until this job exists.

---

## PR5 — Serialize reconciliation per bank account

**Branch:** `cursor/reconciliation-per-account-serialization-bed3`  
**Depends on:** PR1 (reduces urgency; still useful as defense in depth)

### Problem

Two workflow instances for the same account at different minutes could overlap if an older job is slow. Ordering guard only blocks **prepare** of newer jobs when an older job is incomplete — not concurrent **execute** of overlapping plans.

### Plan

1. **Strengthen ordering guard**
   - Block prepare when *any* incomplete reconciliation exists for `entityKey`, not only `scheduledAt < current` (or keep time ordering but add `status IN (RUNNING, VERIFYING)` lock).

2. **Optional: claim credits at header phase**
   - `UPDATE Credit SET status = 'RECONCILING' WHERE id IN (…)` — requires new enum value and migration; only if PR1 + ordering guard insufficient.

3. **Scheduler dispatch tweak**
   - When dispatching, don't start a second `RECONCILIATION` job for the same `entityKey` if one is `RUNNING` (filter in `loadRecoverableScheduledJobs` or pre-dispatch check).

### Files

- `system/scheduling/jobs.ts`
- `system/scheduling/scheduler.ts`
- Possibly `database/models/banking.prisma` if adding `RECONCILING`

### Tests

- Start reconciliation, leave in `RUNNING`, attempt second for same account → second prepare blocked or dispatch skipped.
- Different accounts still run in parallel.

### Acceptance criteria

- [ ] At most one active reconciliation workflow per `bankAccountId`.
- [ ] No double-link attempt on same `creditId` under concurrent load.

---

## PR6 — Enforce simulation-before-reconciliation ordering

**Branch:** `cursor/scheduling-pipeline-ordering-bed3`  
**Depends on:** PR1

### Problem

`simulate-trustee-settlement` and `reconcile-trustee` can run same minute with undefined order; reconciliation may plan before debits exist.

### Plan

1. **Define pipeline precedence per entity**
   ```
   simulate-merchant-remittance  →  reconcile-trustee
   issue-trustee-settlements     →  simulate-trustee-settlement  →  reconcile-trustee
   ```

2. **Extend `preparePlan` guards** (mirror existing reconciliation older-job check)
   - Before `reconcile-trustee` prepare: assert no incomplete `SETTLEMENT_SIMULATION` / `REMITTANCE_SIMULATION` for same `entityKey` with `scheduledAt <= this run`.

3. **Dispatch ordering**
   - Sort recoverable jobs: simulation types before reconciliation for same `entityKey` + `scheduledAt`.

4. **Document cron alignment**
   - README note: simulation cron should fire before reconciliation cron (or same minute with ordering guard).

### Files

- `system/scheduling/jobs.ts`
- `system/scheduling/scheduler.ts`
- `README.md` (short pipeline note)

### Tests

- Same-minute discover: simulation + reconciliation → simulation completes first, reconciliation sees debits.
- Reconciliation prepare fails if simulation job same entity still `RUNNING`.

### Acceptance criteria

- [ ] Reconciliation plan includes credits/debits created by same-minute simulation jobs.
- [ ] No silent "wait until next cron" when simulation was due same minute.

---

## PR7 — Terminal failure state for stuck scheduled jobs

**Branch:** `cursor/scheduling-job-failure-terminal-bed3`  
**Depends on:** PR5, PR6 (optional; can ship independently)

### Problem

Jobs never reach `FAILED`; stuck `RUNNING` jobs block newer reconciliations forever via older-job guard.

### Plan

1. **Add `FAILED` to `ScheduledJobStatus`**
   - Migration + enum update.

2. **Failure threshold in `recordScheduledJobFailure`**
   - After `failureCount >= MAX_FAILURES` (e.g. 10), set `status = FAILED`.

3. **Pipeline unblock**
   - Older-job guard: ignore `FAILED` jobs (treat as terminal).
   - Log + `lastError` retained for ops.

4. **Recovery UX**
   - Admin/manual reset: `FAILED → DISCOVERED` with new plan (out of scope for auto).

5. **ReconciliationRun cleanup**
   - Leave partial `Reconciliation` header? Document as orphaned; optional cleanup job later.

### Files

- `database/models/scheduling.prisma`
- New migration
- `system/scheduling/jobs.ts`
- `system/scheduling/workflow.ts`

### Tests

- Force verify failure repeatedly → job `FAILED`.
- Newer reconciliation for same account can prepare after prior job `FAILED`.
- Partial writes + `FAILED` → documented orphan state.

### Acceptance criteria

- [ ] Permanently broken jobs don't block the pipeline indefinitely.
- [ ] `failureCount` and `lastError` visible on `ScheduledJobRun`.

## PR5 — Serialize reconciliation per bank account

| Phase | PR | Effort |
|-------|-----|--------|
| 1 | PR1 Account scoping | Medium — query changes + multi-account tests |
| 1 | PR2 Overpayment guards | Small — matching logic + tests |
| 2 | PR3 Match retry + MANUAL stub | Small |
| 2 | PR4 Touched-advice updates | Medium — plan shape + verify changes |
| 2 | PR8 Overdue advice job | Medium — new scheduled task + tests |
| 3 | PR5 Serialization | Small–medium |
| 3 | PR6 Pipeline ordering | Medium — scheduling guards |
| 4 | PR7 Terminal failure | Medium — schema migration |

PR1 + PR2 can ship as first release (critical correctness). PR3 + PR4 + PR8 as second (matching hardening + correct overdue semantics). PR5–PR7 as operational hardening.

---

## PR template snippet (reuse per PR)

```markdown
## Summary
[One sentence: what correctness gap this closes]

## Motivation
[Link to audit finding #N]

## Changes
- …

## Test plan
- [ ] `pnpm test tests/workers/scheduled-jobs.test.ts`
- [ ] New test: …

## Follow-ups
- PR#… (if any)
```
