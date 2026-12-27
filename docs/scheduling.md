# Scheduling

The scheduler uses Postgres as its source of truth and the [Workflow SDK](https://useworkflow.dev) for durable timers and job execution. On Vercel, workflows run on Vercel Workflow; locally and in tests they run in-process on the SDK's Local World.

```text
Schedules in Postgres (merchant and trustee cron expressions)
      |
      v
donationScheduler run for minute M          (workflows/scheduler)
  sleep until M  (uses no compute)
  process M: discover due jobs, dispatch recoverable jobs,
             persist next minute N in SchedulerState
  start the run for minute N, then end
      |
      | one run per job, keyed by job ID
      v
donationJob run                             (workflows/job)
  prepare immutable plan, then one durable step per phase
      |
      | idempotent writes and DB verification
      v
COMPLETED in ScheduledJobRun

Donation created / weekly Vercel Cron ---> ensureScheduler(): restart the chain if it stopped
```

The scheduler is a chain of short runs rather than one endless run, so no run's event log grows without bound, and on Vercel each new run starts on the latest deployment. Each run owns its logical minute through a deterministic hook token (`donation-scheduler:<minute>`). Starting a run for a minute that another run already owns is refused, so duplicate or rescheduled chains merge instead of running twice.

Each job also persists a deterministic ID, immutable plan, status, attempts, and result key. Job runs are keyed by job ID (`scheduled-job:<id>`): a job whose run is still active keeps it, and a job whose run ended without completing gets a new run on the next dispatch. Repeated or concurrent delivery is safe because writes are idempotent and completion verifies stored results against the plan. Issuing a remittance takes several dependent writes, so it runs in one transaction that locks the job's row: a second attempt waits, then finds the first one's result. Steps retry up to five times; failures are recorded on `ScheduledJobRun` and a job becomes `FAILED` after five recorded failures.

## Job Definitions

Each kind of job has one file in `system/scheduling/jobs/`. It holds the job's name, schedule, plan format, planning, work and verification. To add a job, add its type to `ScheduledJobType` in the database, write its file, and add it to the list in `system/scheduling/jobs/index.ts`. Everything else reads that list.

| File in `system/scheduling/` | What it does                                                              |
| ---------------------------- | ------------------------------------------------------------------------- |
| `definition.ts`              | What a definition contains. `defineJob` is for a job that works in one go |
| `reconciling.ts`             | The steps shared by the three jobs that reconcile an account              |
| `readiness.ts`               | Checks that other jobs have finished first                                |
| `index.ts`, `schedules.ts`   | Which jobs are due, and when the next one is                              |
| `dispatch.ts`                | Storing due jobs, and choosing which runs next                            |
| `plans.ts`                   | Storing and reading plans                                                 |
| `phases.ts`                  | Running one step of a job                                                 |

Job status changes are in `repositories/scheduled-job.ts`.

Plans are stored as JSON and checked by a zod schema. A job may be planned before a deploy and run after it, so a schema must keep reading the plans that are already stored: add fields as optional, and don't rename any. `tests/integration/saved-plans.test.ts` holds a stored plan of every job.

## Scheduler Position and the Watchdog

`SchedulerState` holds the next unprocessed logical minute. `ensureScheduler()` points the chain at the earlier of that minute and the next due minute, then starts the run that owns it if none does. It never skips a persisted minute, so a stopped chain replays the minutes it missed when restarted; replay is safe because job IDs are deterministic and writes are idempotent. While jobs are still recoverable, the next minute is at most one minute away (`reason: 'recovery'`).

`ensureScheduler()` runs:

- after each donation is created;
- from the weekly Vercel Cron watchdog, `GET /api/cron/scheduler`, protected by `CRON_SECRET`; it never runs business jobs itself; and
- whenever an operator calls that route.

When a schedule changes, call `ensureScheduler()` so the chain wakes for an earlier minute if needed. A run for the old minute still wakes, finds nothing due, and merges into the chain.

If processing a minute keeps failing, the run retries it every minute up to 30 times without advancing the persisted position, then ends. The next `ensureScheduler()` call restarts from that minute.

## Database Wake-Ups

Neon suspends an idle database after five minutes, and the free plan allows 100 compute hours a month. Every minute with something due wakes the database and keeps it awake for at least those five minutes, so the number of separate due minutes matters more than the number of jobs.

All merchants therefore rotate their acknowledgements in the same minute, on the hour. When adding a merchant or a schedule, reuse a minute that is already due. Five merchants rotating 12 minutes apart kept the database awake for about 12 hours a day.

## Campaign Upkeep

After dispatching the jobs of a minute, the scheduler renews ended campaigns and removes old donations ([rules](product-status.md#campaign-periods)). It has no schedule of its own, so it never wakes the database. A failure is logged as `Campaign upkeep failed` and tried again the next minute; it does not hold up the jobs.

Each run removes at most 200 acknowledgement reports per campaign, with their donations, and 1,000 finished job records. Each run that changed something logs `campaign upkeep completed` with the counts.

**Removal cannot be undone.** To see what would be removed by a date, without changing anything:

```bash
pnpm cleanup:preview 2028-03-22
```

It reads the database in `DATABASE_URL` and counts only the donations that exist now.

## Unused Profiles

Right after removing old donations, the scheduler deletes [unused profiles](product-status.md#unused-profiles), at most 1,000 per minute it processes. It also clears expired sign-in and password reset attempts, which contain email addresses. Runs that deleted profiles log `unused profiles removed` with the count; a failure logs `Removing unused profiles failed`.

`User.lastUsedAt` decides. Better Auth sets it when a session is created or renewed. Every page load asks for that through `instrumentation-client.ts`, and a session is renewed at most once a day, so the time can lag the last visit by a day.

**This cannot be undone either.** `pnpm cleanup:preview <date>` also counts the profiles that would be deleted by that date. It shows no names or addresses.

## Pipeline Ordering

The scheduled financial path includes:

1. acknowledgement rotation, which first fills the closing period with [generated donations](product-status.md#generated-donations);
2. remittance advice, which first does the same for periods it ends early, and reminders;
3. simulated merchant bank credits;
4. incoming reconciliation;
5. trustee payment schedule and charity settlement advices;
6. simulated trustee bank debits;
7. outgoing reconciliation; and
8. donation release and tracking updates.

Remittance advices and settlement advices are both issued in three steps: prepare a plan, apply it, and verify the stored records against it (`services/collection/remittance.ts` and `services/delivery/settlement.ts`). A remittance plan names the remittances to bill and the one that replaces them if several are owed. It has no amounts, because the current period can still receive donations when the plan is made. Verification compares the issued amount with the donations instead. A remittance that closes after the plan was made is left to the next job.

A donation and a closing period lock the same rows, in the [order that all money code uses](architecture.md#saving-changes-to-money-records). A donation that arrives while its period closes is therefore either part of the stored totals or goes into the next period.

A merchant without donations has nothing to pay. Its remittance is closed but never issued, so no advice, bank credit, or reminder follows.

Same-minute simulation jobs run before jobs that plan reconciliation. This applies to standalone `reconcile-trustee` at 00:00, `collect-overdue-remittances`, and `settle-overdue-settlements`. Preparation is blocked while an incomplete simulation for the same entity is due at or before the pipeline minute.

An account is reconciled at most once per minute. Every merchant's `collect-overdue-remittances` is due in the same minute, so the scheduler dispatches one at a time, a minute apart. The first reconciles the account and the others use its result. Their records all carry the minute they were due.

## Running Jobs by Hand

Staff can run any job early from `/ground` ([deployment](deployment.md#staff-controls), [use](demo-guide.md#move-a-donation-along-during-a-live-demo)). These are the scheduler's own jobs and phases, run in the request instead of in a workflow. The code is in `system/operator/manual.ts` for single jobs and `system/operator/stages.ts` for following one donation.

- **Time.** A manual job takes the first minute from now that has no job of its kind and none due. Job IDs contain the minute, so taking a scheduled one would make the scheduler skip its own run.
- **Ending a period early.** Rotation and issuance only act on periods that have ended, so a manual run first moves the end of the current period to its own minute. The next period opens as usual and ends at its normal time.
- **Records.** The `key` in a manual job's `inputJson` starts with `ground-`. Each action also logs a `ground action` line.
- **Unfinished jobs.** The scheduler finishes a manual job that was left part-way, as it does its own.

## Runtime Testing

`pnpm dev` runs the full scheduler: a donation starts the chain and workflows execute in-process. Sleeps only advance while the dev server runs. `pnpm test` covers orchestration against disposable Postgres databases, including a job run started through the job workflow and a scheduler run that discovers and dispatches a due job.
