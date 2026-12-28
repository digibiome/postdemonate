# Product Status

## Product Purpose

Postdonate Play demonstrates donation traceability. A donor receives a unique donation tag at checkout and can use it to follow the donation through collection, remittance, trustee settlement, reconciliation, and delivery to the charity.

The main users represented in the product are:

- **Donors**, who donate, keep a receipt, track progress, and optionally follow updates through browser notifications.
- **Merchants**, who collect donations and remit the money they owe.
- **Charities**, which receive settled donation funds.
- **The trustee**, which reconciles merchant credits, schedules charity payments, and reconciles outgoing debits.
- **Product and operations teams**, which inspect public reports, tracking history, and the trustee ledger.

See the [Glossary](glossary.md) for unfamiliar roles, statuses, and report codes.

## Shipped Capabilities

### Donation and Discovery

- Five interactive merchant journeys: over-the-counter, cause marketing, online campaign, membership points, and casual fundraising.
- Donation creation through validated server actions and Postgres-backed transactions.
- Stable demo configuration stored in the database rather than seed-order IDs embedded in application code.
- Merchant-specific receipt previews, printable receipts, QR tracking links, and direct “skip to QR code” paths.
- Merchant, campaign, and charity index and profile pages.

### Donor Tracking and Accounts

- Tracking links that nobody can guess: see [Donation Tags](#donation-tags).
- Responsive donation tracking with partner identities, lifecycle status, current role, and audit stages.
- Expandable timelines linking the donation to available acknowledgement, remittance, reminder, settlement, and reconciliation evidence.
- Donation summary and tracking-guide overlays for mobile and desktop.
- Anonymous sessions, secure follow and unfollow actions, and a followed-donations list.
- Browser notifications when a followed donation is remitted, delayed, pending payment, or released. No account is needed.
- Following and notifications are separate: a donor can follow with notifications off. Each browser has its own bell, and signing out turns that browser’s notifications off.
- A test notification, steps for browsers that block notifications, and a list of the account’s devices with a way to turn each one off.
- Email and password accounts, suggested after a donor follows a donation. Creating one or signing in moves the browser’s followed donations and notifications into the account.
- Password reset by email. The link works once, for one hour, and using it signs the account out everywhere. Production needs a Resend key and sender address before it can send.
- Email confirmation. A new account gets a link that works for 24 hours, and the profile page can send another. An unconfirmed account keeps working in every way; the profile only shows that its address is not confirmed. Resetting a password by email also confirms the address. Accounts from before this existed count as unconfirmed.
- Service-scoped tracker profiles, a notification pause control, and confirmed account deletion.

Accounts created earlier with a phone number can add an email and password from their profile while still signed in; once signed out, they cannot sign back in.

### Financial Workflow and Audit

- Acknowledgement, remittance, reminder, settlement advice, payment schedule, bank movement, reconciliation, tracking, and ledger records.
- Retry-safe scheduled progression from collection through release.
- One aggregate trustee payment schedule with one settlement advice per charity.
- Public ACK, REM, RMD, ADV, SCH, and REC audit reports with donation highlighting.
- Private staff controls at `/ground`, off by default, that move a donation through these stages on demand.
- A public trustee ledger at `/ledger`, with paginated credits and debits linked to reconciliation reports. Records of RM0.00 are left out.
- Permanent redirects from legacy RRC and PRC report URLs to REC reports.

## Demonstration Boundaries

Postdonate Play combines real application behavior with controlled financial simulation:

- Donation creation, storage, receipt generation, tracking, reports, account state, and scheduling are application behavior backed by Postgres.
- Merchant bank credits and trustee bank debits are simulated records; the application does not connect to a bank.
- Most donations in an acknowledgement report are generated; see [Generated Donations](#generated-donations).
- Audit reports demonstrate the evidence chain but are not signed financial statements.
- Browser notifications are sent for real in production, and recorded in a local file everywhere else unless live delivery is requested.
- Password reset and confirmation emails follow the same rule.
- The public deployment is a review environment, not a production donation platform.
- The public deployment can lag the current `main` branch; use local development when a documented route is not present in the deployed version.

## Known Limitations

- Automated browser tests run Safari's engine (WebKit), not Safari itself, and only at desktop size. See [Supported Browsers](testing.md#supported-browsers).
- Delivery through real browser push services is not exercised in CI.
- On iPhone and iPad, notifications work only after the site is added to the Home Screen.
- CI builds the application but intentionally does not apply remote migrations or deploy.

Current and planned work is tracked in GitHub Issues. Use the [Roadmap Guide](roadmap.md) rather than copying issue status into this document.

## Demo Journeys

| Route          | Scenario                                  | Seeded merchant    |           Donation amount |
| -------------- | ----------------------------------------- | ------------------ | ------------------------: |
| `/mcgyver`     | Over-the-counter checkout donation        | Mcgyver            | RM0.08, RM1.00, or RM5.00 |
| `/besco`       | Cause-marketing purchase                  | Verdant Water      |                    RM1.00 |
| `/melodies`    | Online charity gala                       | Melodies For Meals |                   RM75.00 |
| `/airmalaysia` | Membership-points donation                | AirMalaysia        |                    RM7.71 |
| `/chris`       | Casual fundraiser with delayed remittance | Chris              |                   RM25.00 |

Demo metadata lives in `DemoJourney`, is installed by the numbered migrations, and is read through `services/demo.ts`. Donation creation accepts only the amounts listed above: each journey's `amounts`, where the first is the default.

### Donation Tags

A tag names the partners, the currency, the amount and the time of a donation, then a private code, such as `K7Q2M9XR4TB6W0ZHA`, and a version. Whoever has the whole tag can open the donation, so it is the donor's key as well as its name. The rules are in `domain/donation-tag.ts`.

- **Private code.** 16 characters worked out from the donation and `BETTER_AUTH_SECRET`. Nobody can work it out from the rest of the tag.
- **Public pages.** Reports list donations without the code. Only the donor who arrived from their own tracking page sees a link, to their own donation.
- **Earlier donations.** Tags from before the code existed keep working and stay as guessable as they were.

### Campaign Periods

Demo campaigns run for three months and then start again, so there is always one to donate to. The rules are in `domain/campaign.ts`; the scheduler applies them ([Campaign Upkeep](scheduling.md#campaign-upkeep)).

- **Renewal.** The new period starts when the last one ended. Donations, tracking links, receipts, and followers are not affected.
- **Totals.** Campaign pages show the current period. Merchant and charity pages show all time.
- **Removal.** Donations are removed a year after their period ended, together with their acknowledgement report. A report is kept whole if it holds a donation that someone follows or that has not reached its charity. Tracking and receipt links of removed donations show “not found”.
- **What stays.** Remittances, settlements, reconciliations, and bank records stay, so the ledger does not change. Merchant and charity totals still include removed donations, through two totals on `Partnership`.

### Unused Profiles

Profiles are deleted a year after they were last used, as the terms page says. This covers accounts and the anonymous profiles of browsers. The rules are in `domain/profile.ts`; the scheduler applies them ([Unused Profiles](scheduling.md#unused-profiles)).

- **Staff.** Accounts with [staff access](deployment.md#staff-controls) are kept until it is removed. The year then starts again.
- **What counts as use.** Signing in, or opening any page while signed in or in a browser that has an anonymous profile. Receiving a notification does not count.
- **Staying signed in.** A browser stays signed in, or keeps its anonymous profile, until a year after its last visit.
- **What goes.** The email address, password, sessions, followed donations, and notification subscriptions. Donations stay, but are no longer kept past their [removal date](#campaign-periods) for this follower.

### Generated Donations

So that a donor sees their donation among others, acknowledgement reports are filled with generated donations. `services/collection/generation.ts` does this after a donation, when a period closes, when its remittance is issued, and when its report is opened. The rules are in `domain/generation.ts`:

- **Volume.** When an acknowledgement opens, it draws how many donations a full hour generates, from its journey's `generationMinCount` to `generationMaxCount`. They are spread over the hour, each minute getting its share give or take half, and only those whose time has come are added. A report therefore grows as the hour passes: McGyver gets about three a minute.
- **Neighbours.** One or two periods next to the first one with a donor in a remittance are filled too: one before and one after, two after, or two before, as far as the remittance has room. The remittance advice then usually lists two or three filled acknowledgements.
- **Amounts.** Smaller amounts are more common. With McGyver's three, about 80% give RM0.08, 15% RM1.00 and 5% RM5.00. A journey with one amount always uses it.

All of this is random but seeded with the acknowledgement's tag, so repeated and concurrent runs agree and never add a donation twice.

Generated donations are real records that go through remittance and settlement like any other. Only `Donation.source` (`GENERATED` instead of `LIVE`) tells them apart. Other periods without a donor are left empty, and so is one whose remittance has already closed, because its amount is final.

## Public Routes

| Route                                    | Purpose                                             |
| ---------------------------------------- | --------------------------------------------------- |
| `/`                                      | Demo selector and product walkthrough               |
| `/<demo>`                                | Simulated merchant checkout                         |
| `/<demo>/receipt/[tag]`                  | Merchant-specific receipt preview                   |
| `/<demo>/print/[tag]`                    | Printable receipt                                   |
| `/donations`                             | Current user’s followed donations                   |
| `/donations/[tag]`                       | Donor-facing tracking page                          |
| `/track/[id]`                            | Redirect a follower's tracking ID to the donation   |
| `/ledger`                                | Public trustee accounting ledger                    |
| `/campaigns` and `/campaigns/[campaign]` | Campaign discovery and details                      |
| `/charities` and `/charities/[charity]`  | Charity discovery and details                       |
| `/merchants` and `/merchants/[merchant]` | Merchant discovery and details                      |
| `/activate`                              | Create an account or sign in                        |
| `/profile`                               | Tracker account, notifications, and account actions |
| `/terms`                                 | Terms and privacy information                       |
| `/api/auth/[...all]`                     | Better Auth handler                                 |

## Audit Report Routes

| Route                            | Report                                | Behavior            |
| -------------------------------- | ------------------------------------- | ------------------- |
| `/ack/[report]`                  | Acknowledgement                       | Report page         |
| `/rem/[report]`                  | Remittance advice                     | Report page         |
| `/rmd/[report]`                  | Remittance reminder                   | Report page         |
| `/adv/[report]`                  | Charity payment advice                | Report page         |
| `/sch/[report]`                  | Trustee payment schedule              | Report page         |
| `/rec/[report]`                  | Combined credit/debit reconciliation  | Report page         |
| `/rrc/[report]`, `/prc/[report]` | Legacy reconciliation receipt aliases | Permanent redirects |
