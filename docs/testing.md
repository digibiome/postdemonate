# Testing and CI

## Local Confidence Checks

```bash
pnpm format:check
pnpm docs:check
pnpm exec prisma validate
pnpm typecheck
pnpm lint
pnpm check:unused
pnpm test
pnpm build
pnpm check:actions
pnpm test:e2e:production
```

Run only the checks proportionate to the change while iterating, then run every applicable gate before opening a pull request. Do not copy passing test totals or bundle sizes into documentation; use current command and CI output.

## Pure Tests

These files need no database:

| Test file                                           | Ownership                                                                    |
| --------------------------------------------------- | ---------------------------------------------------------------------------- |
| `tests/integration/delivery.test.ts`                | Push and email delivery selection, push service allowlist, and account input |
| `tests/integration/settings.test.ts`                | Missing, half-finished and badly formed environment settings                 |
| `tests/integration/timezone.test.ts`                | Time zones sent by the page                                                  |
| `tests/integration/tracking-presentation.test.ts`   | Status roles, timeline transitions, report links, and expansion              |
| `tests/integration/reconciliation-matching.test.ts` | Partial, excessive, completed credit and debit matching                      |
| `tests/integration/browser-name.test.ts`            | Browser and device names shown in the notification list                      |
| `tests/integration/failure-cases.test.ts`           | Sharing an underpayment among donations, and the payment failure examples    |
| `tests/integration/log.test.ts`                     | The shape of a log line, private values kept out of it, and trying again     |
| `tests/integration/database-address.test.ts`        | How strictly the database's certificate is checked                           |
| `tests/integration/reconciliation-retry.test.ts`    | Match-attempt increments, retry limits, and terminal entries                 |

They share the integration Vitest configuration and domain area.

## Postgres and Workflow Integration Tests

Vitest's global setup migrates a template database once per run. Each integration file then clones it into its own disposable database, which application code, workflow steps, and test SQL all use, and drops it afterwards. The suite connects to `TEST_DATABASE_URL`, falling back to `DATABASE_URL`, and needs permission to create databases. Files run serially.

Workflows run in-process through `@workflow/vitest`, which builds the workflow bundles and uses an isolated Local World.

| Test file                                            | Ownership                                                                                                 |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `tests/integration/donation.test.ts`                 | Seeded journeys, donation creation, acknowledgement links, amounts, and structured errors                 |
| `tests/integration/generation.test.ts`               | Generated donations: targets, period bounds, triggers, and concurrent fills                               |
| `tests/integration/tracking.test.ts`                 | Following, tracking, and account deletion                                                                 |
| `tests/integration/partner-totals.test.ts`           | Donation counts and totals shown on merchant and charity pages                                            |
| `tests/integration/campaign-periods.test.ts`         | Campaign renewal, period totals, and removal of old donations                                             |
| `tests/integration/unused-profiles.test.ts`          | Which unused profiles are deleted, when, and what counts as use                                           |
| `tests/integration/account.test.ts`                  | Accounts, list merging, password reset, email confirmation, sign-in limits, and one notification per step |
| `tests/integration/scheduler.test.ts`                | Scheduler position, due jobs, their order, whole minutes, failures, and a workflow run                    |
| `tests/integration/job-switch.test.ts`               | Turning the scheduled jobs off and on, catching up, and previews                                          |
| `tests/integration/acknowledgement-rotation.test.ts` | Closing a report period and opening the next                                                              |
| `tests/integration/saved-plans.test.ts`              | Reading job plans that an earlier version stored                                                          |
| `tests/integration/simulation.test.ts`               | Simulated bank payments from shops, and damaged job plans                                                 |
| `tests/integration/settlement-issuance.test.ts`      | Paying charities, from planning to released donations                                                     |
| `tests/integration/reconciliation.test.ts`           | Matching bank payments, interrupted steps, partial and excessive payments, and separate accounts          |
| `tests/integration/overdue-collection.test.ts`       | Late remittances and settlements: reminders, shared reconciliations, and retries                          |
| `tests/integration/trustee-balance.test.ts`          | Counting each payment once in the trustee balance                                                         |
| `tests/integration/ground.test.ts`                   | Staff controls: stages for every demo, manual jobs, and free minutes                                      |
| `tests/integration/staff.test.ts`                    | Staff accounts: granting and removing access, first passwords, and who may open the controls              |
| `tests/integration/remittance-plan.test.ts`          | Planning, issuing and verifying remittances, and jobs planned by an earlier version                       |
| `tests/integration/remittance-concurrency.test.ts`   | Simultaneous attempts to issue the same remittance                                                        |
| `tests/integration/remittance-boundary.test.ts`      | Donations made just after a remittance is issued                                                          |
| `tests/integration/period-close.test.ts`             | Donations made while a period closes, and extra open acknowledgements                                     |
| `tests/integration/period-opening.test.ts`           | Opening, closing and issuing periods several times at once, and stopped halfway                           |
| `tests/integration/ledger.test.ts`                   | Ledger entry count, ordering, pagination, and bounds                                                      |

Tests run jobs through `prepareJob` and `runJobPhase` in `system/scheduling/queue/run.ts`, the functions the live scheduler calls. `scheduler.test.ts` also covers whole minutes, and the workflow itself, with a run that discovers a due job and completes it.

Helpers beside the tests set up situations. Add to them before repeating a setup in a test:

| Helper file                          | Sets up                                                                           |
| ------------------------------------ | --------------------------------------------------------------------------------- |
| `tests/integration/fixture.ts`       | A database for the test, cloned from the template                                 |
| `tests/integration/demos.ts`         | The IDs of a demo, its trustee account, and a second account                      |
| `tests/integration/donations.ts`     | A donation made the way checkout makes it                                         |
| `tests/integration/jobs.ts`          | A scheduled job, and running all or some of its steps                             |
| `tests/integration/remittances.ts`   | A remittance that is closed, owed, overdue, or paid, with its report and donation |
| `tests/integration/settlements.ts`   | A settlement that is still to be paid to a charity                                |
| `tests/integration/interruptions.ts` | Work that stops where it would write to a table                                   |

## Browser Tests

Playwright starts `pnpm dev` against the database in `DATABASE_URL`:

```bash
pnpm run db:migrate
pnpm exec playwright install chromium firefox webkit
pnpm run test:e2e                     # every browser
pnpm run test:e2e --project=chromium  # one browser
```

The dev server can hide faults that only a production build has, and it grows past 6 GB of memory over the whole suite. CI therefore tests the build, in two steps:

```bash
pnpm build
pnpm test:e2e:production  # every test except those tagged @dev, against `pnpm start`
pnpm test:e2e:dev         # the tests tagged @dev, against `pnpm dev`
```

Tag a test `@dev` only when it needs something that production refuses: the local email or push outbox, or staff controls without a sign-in. Both commands accept `--project`.

Import `test` from `tests/e2e/visitor.ts`, not from Playwright. It gives each test its own visitor address, because a production build limits how often one address may ask for its session.

### Supported Browsers

| Browser                                   | Playwright project | Engine   |
| ----------------------------------------- | ------------------ | -------- |
| Chrome, Edge, and other Chromium browsers | `chromium`         | Chromium |
| Firefox                                   | `firefox`          | Gecko    |
| Safari                                    | `webkit`           | WebKit   |

Every browser test runs in all three projects, at desktop size. Playwright's WebKit is Safari's engine, not Safari itself, so it does not cover what Apple adds around it, such as push notifications, or Home Screen apps on iPhone and iPad.

Known differences:

- WebKit: the tests add a stand-in for the Push API, which Playwright's build lacks and Safari has.
- Firefox: form history is off. Its list of remembered entries opens just after a test fills in a field, and swallows the next click.

### What the Tests Cover

`tests/e2e/donor-journey.spec.ts` holds the McGyver journeys. The main journey creates a donation, verifies receipt and tracking, opens the acknowledgement report, and opens the tracking page. A second journey turns on notifications without an account, switches the bell off and on, then creates an account, turns on notifications in a second browser, turns off the first from the device list, signs out, and signs back in to the same list. A third covers blocked notifications, and another a first visit from a shared link. A fourth resets a forgotten password with the link from the local email outbox, and another confirms a new account’s address the same way. Another checks that the donation summary’s QR code holds the full tracking address. The staff controls test opens a delivered donation’s reconciliation report from the timeline, the old `/prc` and `/rrc` addresses, and the ledger. Another set checks that the McGyver receipt and printout show each selectable donation amount. `tests/e2e/pages.spec.ts` covers unknown shop, charity and campaign addresses, receipts and printouts of donations that do not exist, screen reader labels, the home screen name, and that every layout saves to the home screen as one app that opens at the demo home page. `tests/e2e/failure-cases.spec.ts` reads the payment failure examples. The tests stand in for the browser’s push subscription, and `PUSH_DELIVERY=local` keeps the server from contacting a push service. `EMAIL_DELIVERY=local` does the same for email.

`tests/e2e/demo-journeys.spec.ts` takes a donor through Besco, Melodies, AirMalaysia, and Chris, from the demo home page to checkout, receipt, printout, and tracking. One shared journey runs for all four; each demo lists only its own checkout, receipt lines, amount, campaign, partner, and charity. It also checks that every picture those pages, and the campaign pages, ask for exists, and that the arrow on Besco’s note does not cover its text on phones, tablets, and desktops. Behavior that does not depend on the demo, such as reports, following, and accounts, stays in the McGyver journeys.

`tests/e2e/donation-errors.spec.ts` submits a duplicate donation from every checkout and from **Skip to QR code**, and checks that the donor sees the returned error.

`tests/e2e/dark-mode.spec.ts` opens the main pages in light and dark mode, checks the background, and checks that print stays black on white.

`tests/e2e/visits.spec.ts` checks that opening any kind of page reports the visit, which keeps a profile from being deleted, and that a visit alone does not create a profile.

`tests/e2e/ground.spec.ts` takes a donation to the charity from the staff controls and runs a single job. These use the open, local mode. Another test, against the build, signs in at `/ground` as a donor, who is refused, and as staff, then signs out. The other sign-in rules are covered by integration tests.

Browser tests should cover rendered journeys and navigation. Retry safety and reconciliation invariants belong in pure or integration tests.

## Continuous Integration

`.github/workflows/ci.yml` runs on pull requests and pushes to `main`. Both jobs run a Postgres 17 service container.

The validation job checks:

- documentation formatting and repository-local links;
- Prisma validation and generated-client consistency;
- type-checking;
- source formatting;
- lint, including which folder may import from which, and that no exceptions were added;
- unused files, exports and packages;
- pure and integration tests; and
- the Next.js build, including workflow bundles, and which functions it makes callable.

The browser job runs once per supported browser, side by side, each with its own database. A new push to a pull request cancels the checks on its older commits; runs on `main` always finish. Each run installs its browser, applies all migrations, builds the site, runs that Playwright project against the build, then runs the `@dev` tests against the dev server. It retains the HTML reports as `playwright-report-<browser>`, with the `@dev` report in its `dev` folder. A failed test is retried, and the report includes a trace of the first retry. A failure in one browser does not stop the others.
