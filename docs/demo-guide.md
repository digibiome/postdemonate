# Product Walkthrough

This walkthrough gives a product manager or new team member a first successful Postdonate Play journey. It works on the [live review deployment](https://demo.postdonate.com) or at `http://localhost:3000` after following [Local Development](local-development.md).

Allow about five minutes.

## 1. Choose a Donation Journey

1. Open the home page.
2. Expand **McGyver**.
3. Select **Start demo**.

Expected result: a simulated McGyver checkout opens. The other entries demonstrate different donation contexts, but McGyver is the automated reference journey.

## 2. Complete the Donation

1. Choose a donation amount.
2. Complete the simulated checkout action.

Expected result: Postdonate creates a donation and opens a McGyver receipt. The donation is stored in Postgres; no real payment is taken.

If you only want to inspect tracking, return home and use **Skip to QR code** under McGyver.

## 3. Inspect the Receipt and Tracking Tag

On the receipt, identify:

- the donation amount and campaign;
- the unique donation tag;
- the QR code and tracking link; and
- the print action.

Select **View tracking**. The QR encodes the environment's public demo URL (`NEXT_PUBLIC_DEMO_URL`, or the deployment's own URL on a Vercel preview), so scanning it opens the donation you just created.

Expected result: `/donations/[tag]` opens for the donation created in the previous step. The tag is the stable key connecting the donor experience to later audit evidence.

## 4. Explore Donation Tracking

On the tracking page:

1. Review the current owner and lifecycle status.
2. Expand the DON, REM, and DLV timeline stages.
3. Open **Donation summary**.
4. Dismiss the summary and return to the timeline.

Expected result: the page explains the current state even when future audit evidence does not exist yet. The summary contains the donation, merchant, campaign, charity, and QR details.

Use the [Glossary](glossary.md) for lifecycle and report terminology.

## 5. Open the Acknowledgement Report

Open the ACK report linked from the donation timeline.

Expected result: the public acknowledgement report opens with the donation highlighted. This demonstrates that donor tracking links to underlying audit evidence rather than only displaying a status label.

Later reports appear as scheduled jobs advance the donation. The review environment may show different timestamps and available reports depending on when the donation was created.

## 6. Inspect the Trustee Ledger

Open `/ledger` from the same environment. The route is available in the current repository; if the live review deployment returns 404, use the local application because that deployment has not yet been refreshed with the ledger route.

Expected result: the page shows the trustee account balance and available credit or debit movements. Reconciled movements link to REC reports. A newly prepared environment may have no movements until scheduled financial jobs have run.

## 7. Understand Optional Account Activation

The tracking page offers browser notifications, with no account needed. Once a donor turns them on, the page suggests an email and password account to keep the list outside that browser.

- Choose **Get notified** and allow notifications. This also follows the donation. To follow without notifications, choose **Follow** instead.
- Use the bell beside **Following** to turn notifications off or on. The bell is for the browser you are using and covers every donation you follow; the line at the end of the card says what is on.
- With the bell on, choose **Send me a test** to see a notification straight away.
- With an account, open **Profile** to see your devices and turn any of them off.
- Optionally choose the account suggestion below it, and confirm the donation appears under `/donations`.

## Move a Donation Along During a Live Demo

A donation normally takes about a day to reach the charity. Staff can move it on demand at `/ground`, once it is [switched on](deployment.md#staff-controls).

1. Open `/ground` and sign in with your staff account. On a local server there is no sign-in.
2. Choose **Make a donation**, or open one you made in the demo from **Latest donations**.
3. Press **Next** to run one stage at a time, or **Run the rest** to take it to the charity.
4. Open the links beside each finished stage to show the reports.

Before using it on the live demo:

- **The data is shared.** Every stage runs a real scheduled job. Other donations at the same merchant move with yours, and the trustee stages move every merchant's.
- **It can notify real people.** Reconciling tells followers that their donation moved. The page asks first, and says how many people could hear about it.
- **It uses the current time.** Reports show when you ran each stage, rounded up to the minute, not the evening or morning it would normally happen.

**Scheduled jobs** turns the hourly and daily jobs off and on for the whole site. While they are off, donations wait until you move them here.

**Run a single job** is for engineers. It runs one job for one merchant or the trustee account, a step at a time or in one go.

## What This Demonstrates

After this walkthrough, you should be able to explain:

- how a donation receives a traceable tag;
- how the donor moves from receipt to tracking;
- how status is supported by audit reports;
- which bank movements are simulated; and
- why an account is optional for tracking and notifications.

For shipped scope and limitations, continue to [Product Status](product-status.md). For planned work, use the [Roadmap Guide](roadmap.md).
