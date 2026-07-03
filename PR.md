# Split-to-PRs: Bank Reconciliation Hardening

Eight PRs in dependency order. Each is independently reviewable; later PRs assume earlier ones are merged unless noted.

**Progress:** PR1–PR6 and PR8 are merged on `main`. **PR7** (terminal job failure) is the only remaining item.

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
  PR4 --> PR8[PR8 Overdue pipelines]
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

### Merge status

| PR | GitHub | Status |
|----|--------|--------|
| PR1 | #2 | Merged |
| PR2 | #3 | Merged |
| PR3 | #4 | Merged |
| PR4 | #5 | Merged |
| PR5 | #7 | Merged |
| PR6 | #8 | Merged (includes PR8) |
| PR8 | #8 | Merged (shipped with PR6) |
| PR7 | — | **Remaining** |

---

## PR1 — Scope reconciliation to trustee bank account

**Status:** Merged ([#2](https://github.com/donaidsystem/play/pull/2))  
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

- [x] `getEntries` / `getAdvices` never return rows for another `bankAccountId`.
- [x] Closing balance uses only scoped entries.
- [x] No open remittance/settlement outside scope gets `lastReconciliationTag` from this run.

### Risks / notes

- Merchants mapped to multiple trustee accounts remain ambiguous (`resolveMerchantTrusteeAccount` already throws). Document that remittance scoping follows the same single-account rule.

---

## PR2 — Reject overpayment and under-allocation at match time

**Status:** Merged ([#3](https://github.com/donaidsystem/play/pull/3))  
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

- [x] No persisted remittance/settlement has `balance < 0`.
- [x] Overpayment never marks donations `REMITTED` / `RELEASED`.

### Risks / notes

- Real banks sometimes send aggregate transfers covering multiple advices — out of scope; document as future "split matching" work.

---

## PR3 — Match retry limit and MANUAL reconciliation stub

**Status:** Merged ([#4](https://github.com/donaidsystem/play/pull/4))  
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

- [x] `UNMATCHED` records are **not** included in scheduled `getEntries`.
- [x] Auto-match failures retry up to 5 reconciliation runs before `UNMATCHED`.
- [x] `MANUAL` accounts skip auto-match; entries remain `UNRECONCILED`.
- [x] Once `RECONCILED`, never reprocessed.

---

## PR4 — Only update advices touched in this reconciliation run

**Status:** Merged ([#5](https://github.com/donaidsystem/play/pull/5))  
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

**PR8:** a separate scheduled job scans open advices where `dueBy < now` and `balance > 0`, and applies the overdue column **without** requiring bank activity. Donor timelines then show overdue independent of REC runs. *(Merged with PR6 — see PR8 section.)*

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

- [x] Untouched advices are identical before/after reconciliation.
- [x] Donation statuses only change when their advice was touched.

---

## PR8 — Overdue pipelines with preliminary reconciliation

**Status:** Merged ([#8](https://github.com/donaidsystem/play/pull/8), shipped with PR6)  
**Branch:** `cursor/scheduling-overdue-advice-marking-a3e9`  
**Depends on:** PR4

### Problem

PR4 stops reconciliation from stamping `DELAYED` / `PENDING` on untouched advices. Without replacement jobs, overdue signals would never appear. Running overdue marking concurrently with reconciliation also races on advice rows.

### Status model (after PR4 + PR8)

| Layer | Open (before due) | Bank partial pay | Calendar overdue | Fully paid |
|-------|-------------------|------------------|------------------|------------|
| Remittance | `ISSUED` | `PARTIAL` | `DELAYED` + supplementary | `RECEIVED` |
| Settlement | `SCHEDULED` | `PARTIAL` | `PENDING` + supplementary | `RELEASED` |
| Donation (credit) | `ACKNOWLEDGED` / `ISSUED` | unchanged | `DELAYED` | `REMITTED` |
| Donation (debit) | `SCHEDULED` | unchanged | `PENDING` | `RELEASED` |

**Reconciliation** (standalone or preliminary): match bank rows → update balance → `PARTIAL` or terminal status. Never sets `DELAYED`/`PENDING`.

**Overdue pipelines**: preliminary reconciliation first, then calendar marking. Supplementary notices created **on delay only** (`RemittanceSupplementary`, `SettlementSupplementary`).

### Pipeline architecture

Two phased workflow subjobs, each embedding preliminary reconciliation:

| Job | Entity | Cron (demo UTC) | Phases |
|-----|--------|-----------------|--------|
| `collect-overdue-remittances` | `merchantId` | `0 12 * * *` (`overdueRemittanceFrequency`) | preliminary REC → mark overdue remittances |
| `settle-overdue-settlements` | `bankAccountId` | `0 3 * * *` (`overdueSettlementFrequency`) | preliminary REC → mark overdue settlements |
| `reconcile-trustee` (standalone) | `bankAccountId` | `0 0 * * *` only | full REC before settlement advice at 01:00 |

Demo day order (UTC):

```
00:00  reconcile-trustee (standalone — only REC before settlement advice hour)
01:00  issue-trustee-settlements
02:00  simulate-trustee-settlement
03:00  settle-overdue-settlements (preliminary REC + overdue settlements)
11:00  issue-merchant-remittance
11:30  simulate-merchant-remittance
12:00  collect-overdue-remittances (preliminary REC + overdue remittances)
```

### Mutex

`assertBankAccountReconciliationAvailable` blocks prepare when any incomplete `ReconciliationRun` or `OverdueRun` exists for the same trustee `bankAccountId`. Sequential subjobs inside one workflow eliminate collector/settler vs preliminary REC races.

### Plan

1. Add `PARTIAL` to `RemittanceStatus` / `SettlementStatus`.
2. Add `SettlementSupplementary` (mirror `RemittanceSupplementary`).
3. Add `OverdueRun` tracking + job types `REMITTANCE_OVERDUE_COLLECTION`, `SETTLEMENT_OVERDUE_SETTLEMENT`.
4. Encapsulate reconciliation phases in `services/banking/reconciliation/run.ts` for standalone and preliminary use.
5. Implement `services/banking/overdue.ts` — collector (merchant) and settler (trustee).
6. Extend `DonationJobWorkflow` phased branches for both pipeline types.
7. Schema/seed: `reconciliationFrequency` → `0 0 * * *`; add overdue frequency columns.

### Files

- `database/models/{remittance,settlement,merchant,banking,scheduling}.prisma`
- `database/migrations/0008_overdue_pipeline.sql`
- `services/banking/reconciliation/run.ts`, `config.ts`, `index.ts`
- `services/banking/overdue.ts`
- `system/scheduling/{types,jobs,workflow,merchants,trustees,index}.ts`
- `tests/workers/harness.ts`, `scheduled-jobs.test.ts`
- `database/seed.ts`

### Tests

- Overdue remittance: preliminary REC → `DELAYED` + supplementary + donation `DELAYED`; no `lastReconciliationTag` on overdue transition.
- Partial pay via REC → advice `PARTIAL`; collector later → `DELAYED` + supplementary.
- Settler mirror for settlements.
- Mutex: second pipeline blocked while first incomplete.
- Standalone REC only at 00:00 in seed.

### Acceptance criteria

- [x] Reconciliation never sets calendar overdue statuses.
- [x] Overdue pipelines run preliminary REC then marking in one workflow.
- [x] Supplementary created on delay transition only.
- [x] Donation statuses remain `ISSUED`/`ACKNOWLEDGED`/`SCHEDULED` until delay or full pay.
- [x] At most one active bank reconciliation pipeline per trustee account.

### Risks / notes

- Donor timeline partiality is inferred from supplementary + credit reconciliations, not donation status.

---

## PR5 — Serialize reconciliation per bank account

**Status:** Merged ([#7](https://github.com/donaidsystem/play/pull/7))  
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

- [x] At most one active reconciliation workflow per `bankAccountId`.
- [x] No double-link attempt on same `creditId` under concurrent load.

---

## PR6 — Enforce simulation-before-reconciliation ordering

**Status:** Merged ([#8](https://github.com/donaidsystem/play/pull/8))  
**Branch:** `cursor/scheduling-pipeline-ordering-daa4`  
**Depends on:** PR1, PR8

### Problem

Simulation jobs and reconciliation can be discovered for the same minute with undefined order. After PR8, reconciliation also runs as a **preliminary** step inside collector due (`collect-overdue-remittances`) and settler due (`settle-overdue-settlements`), not only as standalone `reconcile-trustee` at 00:00. All three paths call `prepareReconciliation` at prepare time and need bank records to exist first.

### Plan

1. **Define pipeline precedence per entity**
   ```
   simulate-merchant-remittance     →  collect-overdue-remittances (collector due)
   simulate-merchant-remittance     →  reconcile-trustee (standalone 00:00)
   simulate-trustee-settlement      →  settle-overdue-settlements (settler due)
   simulate-trustee-settlement      →  reconcile-trustee (standalone 00:00)
   issue-trustee-settlements        →  simulate-trustee-settlement  →  reconcile-trustee
   ```

2. **Extend `preparePlan` guards**
   - `reconcile-trustee`: block while incomplete settlement or remittance simulation for the trustee account is due at or before this run.
   - `collect-overdue-remittances`: block while incomplete remittance simulation for that merchant is due at or before this run.
   - `settle-overdue-settlements`: block while incomplete settlement simulation for that bank account is due at or before this run.

3. **Dispatch ordering**
   - Sort recoverable jobs: simulation types before phased reconciliation jobs (`RECONCILIATION`, `REMITTANCE_OVERDUE_COLLECTION`, `SETTLEMENT_OVERDUE_SETTLEMENT`) for same `entityKey` + `scheduledAt`.

4. **Document cron alignment**
   - README note: simulation cron should fire before reconciliation/collector/settler cron (or same minute with ordering guard).

### Files

- `system/scheduling/jobs.ts`
- `system/scheduling/scheduler.ts`
- `README.md` (short pipeline note)

### Tests

- Same-minute discover: settlement simulation + settler due → simulation completes first, preliminary REC sees debits.
- Collector due prepare fails if remittance simulation same merchant still incomplete.
- Settler due prepare fails if settlement simulation same account still incomplete.

### Acceptance criteria

- [x] Preliminary and standalone reconciliation plans include credits/debits created by same-minute simulation jobs.
- [x] No silent "wait until next cron" when simulation was due same minute.

---

## PR7 — Terminal failure state for stuck scheduled jobs

**Status:** **Remaining** — only open item in this plan  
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

## Suggested merge order

| Phase | PR | Effort | Status |
|-------|-----|--------|--------|
| 1 | PR1 Account scoping | Medium — query changes + multi-account tests | Merged |
| 1 | PR2 Overpayment guards | Small — matching logic + tests | Merged |
| 2 | PR3 Match retry + MANUAL stub | Small | Merged |
| 2 | PR4 Touched-advice updates | Medium — plan shape + verify changes | Merged |
| 2 | PR8 Overdue pipelines | Medium — preliminary REC subjobs + supplementary | Merged (with PR6) |
| 3 | PR5 Serialization | Small–medium | Merged |
| 3 | PR6 Pipeline ordering | Medium — scheduling guards | Merged |
| 4 | PR7 Terminal failure | Medium — schema migration | **Remaining** |

Phases 1–3 are complete. PR7 closes operational hardening for permanently broken scheduled jobs.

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
