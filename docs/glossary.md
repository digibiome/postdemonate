# Glossary

## People and Organizations

| Term            | Meaning                                                                                            |
| --------------- | -------------------------------------------------------------------------------------------------- |
| Donor           | The person whose donation is tracked.                                                              |
| Merchant        | The organization or fundraiser that collects the donation.                                         |
| Campaign        | The fundraising purpose connected to a charity.                                                    |
| Charity         | The organization intended to receive the donation funds.                                           |
| Trustee         | The party that receives merchant remittances, reconciles money, and schedules charity payments.    |
| Campaign period | Three months in which a demo campaign collects. A new period starts when one ends.                 |
| Partnership     | The configured relationship connecting a service, merchant, campaign, charity, and checkout point. |
| Private code    | The part of a donation tag that keeps others from guessing it. Public reports leave it out.        |
| Point           | The specific checkout, site, application, or collection location where a donation is made.         |

## Donation Lifecycle

| Stage             | Meaning                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------- |
| Donation          | The donor’s contribution and its unique tracking tag.                                        |
| Acknowledgement   | The merchant’s open collection record containing one or more donations.                      |
| Remittance        | The amount the merchant is expected to transfer to the trustee for acknowledged donations.   |
| Reminder          | Evidence that some remittance remains overdue after its due time.                            |
| Settlement advice | The charity-specific amount the trustee plans to pay after incoming money is reconciled.     |
| Payment schedule  | The aggregate trustee payment instruction containing one or more charity settlement advices. |
| Reconciliation    | Matching a bank credit or debit to the expected remittance or settlement evidence.           |
| Release           | The final donation state after the outgoing charity settlement has been reconciled.          |

## Tracking Statuses

| Status       | Plain-language meaning                                                            |
| ------------ | --------------------------------------------------------------------------------- |
| Acknowledged | The donation is recorded under a merchant acknowledgement.                        |
| Issued       | The merchant has been issued a remittance advice.                                 |
| Delayed      | The expected merchant remittance is overdue.                                      |
| Remitted     | Incoming merchant funds have been matched and reconciled.                         |
| Scheduled    | The donation is included in a trustee payment schedule for its charity.           |
| Pending      | The charity settlement is awaiting outgoing bank reconciliation.                  |
| Released     | The outgoing settlement has been reconciled and the donation journey is complete. |

The interface groups progress into three donor-facing timeline stages: **DON** for donation and acknowledgement, **REM** for merchant remittance, and **DLV** for trustee delivery to the charity.

## Report Codes

| Code | Report                    | What it proves                                                          |
| ---- | ------------------------- | ----------------------------------------------------------------------- |
| ACK  | Acknowledgement           | Which donations the merchant collected together.                        |
| REM  | Remittance advice         | What the merchant owes the trustee.                                     |
| RMD  | Remittance reminder       | What remained overdue after the remittance due time.                    |
| ADV  | Settlement advice         | What the trustee plans to pay a specific charity.                       |
| SCH  | Payment schedule          | The trustee’s aggregate outgoing payment plan.                          |
| REC  | Reconciliation            | How bank credits or debits were matched to expected financial evidence. |
| RRC  | Legacy remittance receipt | An older incoming-reconciliation URL that redirects to REC.             |
| PRC  | Legacy payment receipt    | An older outgoing-reconciliation URL that redirects to REC.             |

`PAY` may appear in internal data and tags for the trustee payment schedule; the public report route uses `SCH`.

## Technical Terms

| Term               | Meaning                                                                                             |
| ------------------ | --------------------------------------------------------------------------------------------------- |
| Postgres           | The Neon-hosted database and the source of truth for application records.                           |
| Scheduler chain    | The sequence of short scheduler workflow runs, one per due minute, that dispatches scheduled jobs.  |
| Workflow           | A durable, retryable Workflow SDK execution; one runs each scheduled job.                           |
| Simulation         | Controlled creation of merchant bank credits or trustee bank debits without a real bank connection. |
| Idempotent         | Safe to retry without creating duplicate financial results.                                         |
| Local database     | The developer Postgres database in `DATABASE_URL`, reused across local application runs.            |
| Disposable test DB | A temporary database cloned from a migrated template for one test file and dropped afterward.       |
