# Scheduling

The scheduler uses D1 as its source of truth, one named Durable Object as a timer, and one Cloudflare Workflow for each scheduled job.

```text
Schedules in D1
      |
      v
DonationScheduler
(one named Durable Object)
      |
      | alarm at the next due time
      v
ScheduledJobRun in D1
(deterministic job ID and status)
      |
      | start or resume
      v
DonationJobWorkflow
(one Workflow per job)
      |
      | idempotent writes and DB verification
      v
COMPLETED in D1

Hourly Cron Trigger --------> check and repair the scheduler alarm
```

The Durable Object only decides when to wake up. Each Workflow performs one job. Every job persists a deterministic ID, immutable plan, status, attempts, and result key. Repeated or concurrent delivery is safe because writes are idempotent and completion verifies stored results against the plan.

When a schedule changes, the write path must update D1 and call `rescheduleDonationScheduler`. The hourly Cron Trigger is a repair watchdog: it restores a missing or stale alarm but does not run business jobs itself.

## Pipeline Ordering

The scheduled financial path includes:

1. acknowledgement rotation;
2. remittance advice and reminders;
3. simulated merchant bank credits;
4. incoming reconciliation;
5. trustee payment schedule and charity settlement advices;
6. simulated trustee bank debits;
7. outgoing reconciliation; and
8. donation release and tracking updates.

Same-minute simulation jobs run before jobs that plan reconciliation. This applies to standalone `reconcile-trustee` at 00:00, `collect-overdue-remittances`, and `settle-overdue-settlements`. Preparation is blocked while an incomplete simulation for the same entity is due at or before the pipeline minute.

## Runtime Testing

`pnpm dev` does not run the Durable Object alarm or hourly watchdog. Use `pnpm preview` for the Workers runtime or `pnpm test` for isolated Workerd orchestration coverage.

The Worker suite includes boundaries that start `DonationJobWorkflow` through its Workflow binding and let the `DonationScheduler` alarm discover and dispatch a due job.
