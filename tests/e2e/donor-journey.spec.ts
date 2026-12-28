import { readFile } from 'node:fs/promises';
import { expect, type Page } from '@playwright/test';
import 'dotenv/config';
import { Client } from 'pg';
import { QRCodeSVG } from 'qrcode.react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { publicDonationTag } from '@/domain/donation-tag';
import { test } from '@/tests/e2e/visitor';

/**
 * `next dev` can hang while it optimizes an image, and hung images use up the browser's
 * connections, which holds back a donation. These journeys do not need images.
 */
async function skipImages(page: Page) {
  await page.route('**/_next/image**', (route) => route.abort());
}

test.beforeEach(async ({ page }) => skipImages(page));

/** Safari has the Push API, but Playwright's WebKit build does not, so add the parts the site uses. */
async function ensurePushManager(page: Page) {
  await page.addInitScript(() => {
    if ('PushManager' in window) return;
    class PushManagerStandIn {}
    Object.assign(window, { PushManager: PushManagerStandIn });
    Object.defineProperty(ServiceWorkerRegistration.prototype, 'pushManager', {
      get: () => new PushManagerStandIn(),
    });
  });
}

/** Browsers under test cannot reach a real push service, so stand in for the subscription. */
async function stubPushSubscription(page: Page) {
  await ensurePushManager(page);
  await page.addInitScript(() => {
    const key = 'test-push-endpoint';
    const existing = () => {
      const endpoint = localStorage.getItem(key);
      const keys = { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) };
      return endpoint
        ? ({ endpoint, toJSON: () => ({ endpoint, keys }) } as unknown as PushSubscription)
        : null;
    };
    // Headless browsers may report notifications as denied even when a test grants them.
    Object.defineProperty(Notification, 'permission', {
      get: () => (existing() ? 'granted' : 'default'),
    });
    Notification.requestPermission = async () => 'granted';
    PushManager.prototype.getSubscription = async () => existing();
    PushManager.prototype.subscribe = async () => {
      localStorage.setItem(key, `https://fcm.googleapis.com/fcm/send/${crypto.randomUUID()}`);
      return existing()!;
    };
  });
}

async function ageAcknowledgement(donationTag: string) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query(
    `UPDATE "Acknowledgement" SET "createdAt" = date_trunc('hour', "createdAt") - interval '1 hour'
     WHERE "tag" = (SELECT "acknowledgementTag" FROM "Donation" WHERE "tag" = $1)`,
    [donationTag],
  );
  await client.end();
}

async function donate(page: Page) {
  await page.goto('/mcgyver');
  await page.getByRole('button', { name: 'Round up RM0.08' }).click();
  await expect(page).toHaveURL(/\/mcgyver\/receipt\/[^/]+$/);
  const tag = decodeURIComponent(page.url().split('/').pop()!);
  await page.goto(`/donations/${encodeURIComponent(tag)}`);
  return tag;
}

test('donor can check out, and inspect tracking and reports', async ({ page }) => {
  // Headless Chromium blocks notifications. The tracking page then explains that in a longer note,
  // which moves the report link just as the test clicks it.
  await stubPushSubscription(page);
  await page.goto('/mcgyver');

  await page.getByRole('button', { name: 'Round up RM0.08' }).click();
  await expect(page).toHaveURL(/\/mcgyver\/receipt\/[^/]+$/);
  await expect(page.getByRole('link', { name: 'View tracking' })).toBeVisible();
  // The receipt's QR tracking link points at the configured demo host, not a hardcoded one.
  const tag = decodeURIComponent(page.url().split('/').pop()!);
  await expect(page.getByRole('link', { name: tag, exact: true }).first()).toHaveAttribute(
    'href',
    new RegExp(
      `^${(process.env.NEXT_PUBLIC_DEMO_URL ?? 'http://localhost:3000').replace(/\/+$/, '')}/donations/`,
    ),
  );

  await page.getByRole('link', { name: 'View tracking' }).click();
  await expect(page).toHaveURL(/\/donations\/[^/]+$/);
  await expect(page.getByRole('heading', { name: 'Tracking', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible();

  const auditReport = page.locator('a[href^="/ack/"]').first();
  await expect(auditReport).toBeVisible();
  // Reports fill up over the hour, so give this one the whole previous hour: McGyver reaches at least 175.
  await ageAcknowledgement(tag);
  await auditReport.click();
  await expect(page).toHaveURL(/\/ack\/ACK-[^/?]+/);
  const rows = page.locator('tr[id^="donation-"]');
  const own = page.locator(`[id="donation-${publicDonationTag(tag)}"]`);
  await expect(own).toHaveClass(/bg-brand-tint/);
  await expect(own).toBeInViewport();
  expect(await rows.count()).toBeGreaterThanOrEqual(175);

  // The donor can open their own donation from the report, and nobody else's.
  await expect(rows.getByRole('link')).toHaveCount(1);
  await expect(own.getByRole('link')).toHaveAttribute('href', `/donations/${tag}`);
  const codes = (await page.content()).match(/-K[0-9A-Z]{16}-V\d+/g);
  expect(codes?.filter((code) => !tag.endsWith(code))).toEqual([]);
  const response = await page.goto(`/donations/${publicDonationTag(tag)}`);
  expect(response?.status()).toBe(404);
});

test('the donation summary has a QR code for the full tracking address', async ({ page }) => {
  const tag = await donate(page);
  await page.goto(`/donations/${encodeURIComponent(tag)}/summary`);

  // The same address always draws the same code, so compare it with one drawn here.
  const base = (process.env.NEXT_PUBLIC_DEMO_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
  const expected = renderToStaticMarkup(
    createElement(QRCodeSVG, {
      value: `${base}/donations/${encodeURIComponent(tag)}`,
      size: 128,
      level: 'H',
      imageSettings: { src: '/logo.svg', width: 32, height: 32, excavate: true },
    }),
  );
  const modules = [...expected.matchAll(/ d="([^"]+)"/g)].at(-1)![1];
  await expect(page.getByRole('article').locator(`svg path[d="${modules}"]`)).toBeVisible();
});

test(
  'donor gets notified first, then keeps the list with an account',
  { tag: '@dev' },
  async ({ page, browser }) => {
    await stubPushSubscription(page);
    const tag = await donate(page);

    const accountPrompt = page.getByRole('link', { name: /saved in this browser only/ });
    await expect(page.getByRole('button', { name: 'Get notified' })).toBeVisible();
    await expect(accountPrompt).toHaveCount(0);

    await page.getByRole('button', { name: 'Get notified' }).click();
    const bellOn = page.getByRole('button', { name: 'Turn off notifications' });
    const bellOff = page.getByRole('button', { name: 'Turn on notifications' });
    const notifiedHere = /You’ll get a notification in this browser/;
    const offHere = /Notifications are off in this browser/;
    await expect(page.getByText(notifiedHere)).toBeVisible();

    await page.getByRole('button', { name: 'Send me a test' }).click();
    await expect(page.getByText(/^Test sent/)).toBeVisible();

    // The bell turns off without unfollowing, survives a reload, and turns back on.
    await bellOn.click();
    await expect(page.getByText(offHere)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Following' })).toBeVisible();
    await page.reload();
    await expect(page.getByText(offHere)).toBeVisible();
    await bellOff.click();
    await expect(bellOn).toBeVisible();
    await expect(page.getByRole('button', { name: 'Following' })).toBeVisible();

    await accountPrompt.click();
    await expect(page.getByRole('heading', { name: 'Create account' })).toBeVisible();
    const email = `donor-${crypto.randomUUID()}@example.test`;
    const password = 'correct horse battery';
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(accountPrompt).toHaveCount(0);
    await expect(page).toHaveURL((url) => decodeURIComponent(url.pathname) === `/donations/${tag}`);
    await expect(page.getByRole('button', { name: 'Following' })).toBeVisible();

    await expect(bellOn).toBeVisible();

    // A second signed-in browser follows the same list but has its own bell.
    const other = await browser.newContext();
    const second = await other.newPage();
    await skipImages(second);
    await stubPushSubscription(second);
    await second.goto('/activate?mode=signin');
    await second.getByLabel('Email').fill(email);
    await second.getByLabel('Password').fill(password);
    await second.getByRole('button', { name: 'Sign in' }).click();
    await expect(second).toHaveURL(/\/donations$/);
    await second.goto(`/donations/${encodeURIComponent(tag)}`);
    await expect(second.getByText(offHere)).toBeVisible();
    await second.getByRole('button', { name: 'Turn on notifications' }).click();
    await expect(second.getByText(notifiedHere)).toBeVisible();
    // The account lists both browsers and can turn off the other one.
    await second.goto('/profile');
    const turnOff = second.getByRole('button', { name: /^Turn off notifications on / });
    await expect(turnOff).toHaveCount(2);
    await expect(second.getByText('(this browser)')).toHaveCount(1);
    await second
      .getByRole('listitem')
      .filter({ hasText: 'added' })
      .filter({ hasNotText: '(this browser)' })
      .getByRole('button')
      .click();
    await expect(turnOff).toHaveCount(1);
    await other.close();
    await page.reload();
    await expect(page.getByText(offHere)).toBeVisible();
    await bellOff.click();
    await expect(bellOn).toBeVisible();

    await page.goto('/profile');
    await expect(page.getByText(email)).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Browser notifications' })).toBeChecked();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).not.toHaveURL(/profile/);
    await page.goto('/donations');
    await expect(page.getByText('No followed donations.')).toBeVisible();

    await page.goto('/activate?mode=signin');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill('wrong password');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('The email or password is incorrect.')).toBeVisible();
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/donations$/);
    await page.getByRole('link', { name: tag }).click();
    // Signing out stopped this browser's updates, so the bell is off until turned on again.
    await expect(page.getByText(offHere)).toBeVisible();
  },
);

test('donor can still follow when notifications are blocked', async ({ page }) => {
  await ensurePushManager(page);
  await page.addInitScript(() => {
    Object.defineProperty(Notification, 'permission', { get: () => 'default' });
    Notification.requestPermission = async () => 'denied';
  });
  await donate(page);
  await page.getByRole('button', { name: 'Get notified' }).click();
  await expect(page.getByText(/Notifications are blocked in this browser/)).toBeVisible();
  await page.getByRole('button', { name: 'Follow', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Following' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Turn on notifications' })).toBeVisible();
  await expect(page.getByRole('link', { name: /saved in this browser only/ })).toBeVisible();
});

test('the timeline stays in place when the browser turns out to block notifications', async ({
  page,
  browser,
}) => {
  const tag = await donate(page);
  const timelineTop = (view: Page) =>
    view
      .getByRole('heading', { name: 'Timeline' })
      .evaluate((heading) => heading.getBoundingClientRect().top + window.scrollY);
  await page.addInitScript(() => {
    Object.defineProperty(Notification, 'permission', { get: () => 'denied' });
  });
  for (const following of [false, true]) {
    if (following) {
      await page.getByRole('button', { name: 'Follow', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Following' })).toBeVisible();
    }
    // Without scripts, the page stays as it is first shown.
    const context = await browser.newContext({
      javaScriptEnabled: false,
      storageState: await page.context().storageState(),
    });
    const first = await context.newPage();
    await skipImages(first);
    for (const width of [320, 390, 820, 1280]) {
      for (const view of [first, page]) {
        await view.setViewportSize({ width, height: 900 });
        await view.goto(`/donations/${encodeURIComponent(tag)}`);
      }
      await expect(page.getByText(/blocked in this browser/)).toBeVisible();
      await expect(first.getByText(/blocked in this browser/)).toHaveCount(0);
      expect(await timelineTop(page), `${width} pixels wide`).toBe(await timelineTop(first));
    }
    await context.close();
  }
});

test('the open menu covers the header of the tracking page', async ({ page }) => {
  await donate(page);
  await page.getByRole('button', { name: 'Menu' }).click();
  const title = page.getByRole('heading', { name: 'Postdonate Menu' });
  await expect(title).toBeVisible();
  await expect(title).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('Profile leads someone without an account to the full account page', async ({ page }) => {
  await page.goto('/donations');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('link', { name: 'Profile' }).click();
  await expect(page).toHaveURL('/activate?redirect=/profile');
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByLabel('Email').fill(`profile-${crypto.randomUUID()}@example.test`);
  await page.getByLabel('Password').fill('correct horse battery');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/profile');
  await expect(page.getByRole('heading', { name: 'Profile', level: 1 })).toBeVisible();
});

test('someone opening a shared tracking link can follow on their first visit', async ({
  page,
  browser,
}) => {
  const tag = await donate(page);
  for (const [choice, bell] of [
    ['Get notified', 'Turn off notifications'],
    ['Follow', 'Turn on notifications'],
  ]) {
    const context = await browser.newContext();
    const visitor = await context.newPage();
    await skipImages(visitor);
    await stubPushSubscription(visitor);
    await visitor.goto(`/donations/${encodeURIComponent(tag)}`);
    await visitor.getByRole('button', { name: choice, exact: true }).click();
    await expect(visitor.getByRole('button', { name: 'Following' })).toBeVisible();
    await expect(visitor.getByRole('button', { name: bell })).toBeEnabled();
    await context.close();
  }
});

/** The newest link to `path` that was emailed to this address. */
async function emailedLink(email: string, path: string) {
  const outbox = await readFile('.email-outbox.jsonl', 'utf8').catch(() => '');
  return outbox
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as { to: string; text: string })
    .filter(({ to }) => to === email)
    .map(({ text }) => text.match(/https?:\S+/)![0])
    .findLast((link) => new URL(link).pathname === path);
}

test('donor can reset a forgotten password', { tag: '@dev' }, async ({ page }) => {
  const email = `forgot-${crypto.randomUUID()}@example.test`;
  const password = 'a brand new password';
  await page.goto('/activate');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('soon forgotten');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/donations$/);
  await page.goto('/profile');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).not.toHaveURL(/profile/);

  await page.goto('/activate?mode=signin');
  await page.getByRole('link', { name: 'Forgot your password?' }).click();
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Send link' }).click();
  await expect(page.getByText(/a reset link is on its way/)).toBeVisible();

  const resetLink = () => emailedLink(email, '/reset-password');
  await expect.poll(resetLink).toBeTruthy();
  const link = (await resetLink())!;

  await page.goto(link);
  await page.getByLabel('New password').fill(password);
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByText(/Your password is changed/)).toBeVisible();

  await page.goto(link);
  await expect(page.getByText('This link has expired or was already used.')).toBeVisible();

  await page.goto('/activate?mode=signin');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/donations$/);
});

test(
  'a new account confirms its email address with the emailed link',
  { tag: '@dev' },
  async ({ page, browser }) => {
    const email = `confirm-${crypto.randomUUID()}@example.test`;
    const confirmLink = () => emailedLink(email, '/confirm-email');
    await page.goto('/activate?redirect=/profile');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill('correct horse battery');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL('/profile');
    await expect(page.getByText('Your email address is not confirmed yet.')).toBeVisible();
    await expect.poll(confirmLink).toBeTruthy();
    const first = (await confirmLink())!;

    await page.getByRole('button', { name: 'Send confirmation email' }).click();
    await expect(page.getByText(/Confirmation email sent/)).toBeVisible();
    await expect.poll(confirmLink).not.toBe(first);

    // People often read email in another browser, where they are not signed in.
    const context = await browser.newContext();
    const mail = await context.newPage();
    await skipImages(mail);
    await mail.goto((await confirmLink())!);
    await expect(mail.getByText(email)).toBeVisible();
    await mail.getByRole('button', { name: 'Confirm email' }).click();
    await expect(mail.getByText('Your email address is confirmed.')).toBeVisible();
    await mail.goto(first);
    await expect(mail.getByText('Your email address is confirmed.')).toBeVisible();
    await context.close();

    await page.reload();
    await expect(page.getByText(`${email} (confirmed)`)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send confirmation email' })).toHaveCount(0);

    await page.goto('/confirm-email?token=made-up');
    await expect(page.getByText(/This link has expired/)).toBeVisible();
  },
);

for (const { choice, donation, total } of [
  { choice: 'Round up RM0.08', donation: '0.08', total: '23.30' },
  { choice: 'RM1', donation: '1.00', total: '24.22' },
  { choice: 'RM5', donation: '5.00', total: '28.22' },
]) {
  test(`McGyver receipt and printout show the chosen ${choice} donation`, async ({ page }) => {
    await page.goto('/mcgyver');
    await expect(page.getByText('SST (8%) 1.72', { exact: true })).toBeVisible();
    await expect(page.getByText('Total 23.22', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: choice, exact: true }).click();
    await expect(page).toHaveURL(/\/mcgyver\/receipt\/[^/]+$/);

    const receipt = page.getByRole('article');
    await expect(receipt.getByText('SST (8%) 1.72', { exact: true })).toBeVisible();
    await expect(receipt.getByText(`Donation ${donation}`, { exact: true })).toBeVisible();
    await expect(receipt.getByText(`Total ${total}`, { exact: true })).toBeVisible();

    await page.goto(page.url().replace('/receipt/', '/print/'));
    await expect(receipt.getByText(`Donation ${donation}`, { exact: true })).toBeVisible();
    await expect(receipt.getByText(`Total ${total}`, { exact: true })).toBeVisible();
  });
}

test('the account pop-up switches between creating an account and signing in', async ({ page }) => {
  await page.goto('/terms');
  await page.getByRole('link', { name: 'Terms & Conditions' }).first().click();
  const popUp = page.getByRole('dialog');
  await expect(popUp.getByRole('button', { name: 'Create account' })).toBeVisible();
  await popUp.getByRole('link', { name: 'I have an account' }).click();
  await expect(popUp.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await popUp.getByRole('link', { name: 'Create an account' }).click();
  await expect(popUp.getByRole('button', { name: 'Create account' })).toBeVisible();
});

test('the full account page switches in place, without a pop-up', async ({ page }) => {
  await page.goto('/activate?redirect=/profile');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText('Create account');
  await page.getByRole('link', { name: 'I have an account' }).click();
  await expect(page).toHaveURL('/activate?mode=signin&redirect=%2Fprofile');
  // One heading and one form: a pop-up would add its own.
  await expect(heading).toHaveText('Sign in');
  await expect(page.getByRole('button', { name: 'Sign in' })).toHaveCount(1);
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(heading).toHaveText('Create account');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a donation is dated when the donor pays, not when the page opened', async ({ page }) => {
  await page.goto('/mcgyver');
  await page.waitForTimeout(3_000);
  const paidAt = new Date();
  await page.getByRole('button', { name: 'Round up RM0.08' }).click();
  await expect(page).toHaveURL(/\/mcgyver\/receipt\/[^/]+$/);
  const tag = decodeURIComponent(page.url().split('/').pop()!);

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  const { rows } = await client.query(
    // The column holds UTC without saying so.
    `SELECT "createdAt" AT TIME ZONE 'UTC' AS "createdAt" FROM "Donation" WHERE "tag" = $1`,
    [tag],
  );
  await client.end();
  expect(rows[0].createdAt.getTime()).toBeGreaterThanOrEqual(paidAt.getTime());
});
