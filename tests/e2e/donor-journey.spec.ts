import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import 'dotenv/config';
import { Client } from 'pg';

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
    const subscription = {
      toJSON: () => ({
        endpoint: `https://fcm.googleapis.com/fcm/send/${crypto.randomUUID()}`,
        keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) },
      }),
    };
    PushManager.prototype.getSubscription = async () => null;
    PushManager.prototype.subscribe = async () => subscription as unknown as PushSubscription;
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
  const own = page.locator(`[id="donation-${tag}"]`);
  await expect(own).toHaveClass(/bg-brand-50/);
  await expect(own).toBeInViewport();
  expect(await rows.count()).toBeGreaterThanOrEqual(175);
});

test('donor gets notified first, then keeps the list with an account', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['notifications']);
  await stubPushSubscription(page);
  const tag = await donate(page);

  const accountPrompt = page.getByRole('link', { name: /saved in this browser only/ });
  await expect(page.getByRole('button', { name: 'Get notified' })).toBeVisible();
  await expect(accountPrompt).toHaveCount(0);

  await page.getByRole('button', { name: 'Get notified' }).click();
  await expect(page.getByText('You’ll get a notification when this donation moves.')).toBeVisible();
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
  await expect(page.getByRole('link', { name: tag })).toBeVisible();
});

test('donor can still follow when notifications are blocked', async ({ page }) => {
  await ensurePushManager(page);
  await page.addInitScript(() => {
    Notification.requestPermission = async () => 'denied';
  });
  await donate(page);
  await page.getByRole('button', { name: 'Get notified' }).click();
  await expect(page.getByText(/Notifications are blocked/)).toBeVisible();
  await page.getByRole('button', { name: 'Follow without notifications' }).click();
  await expect(page.getByRole('button', { name: 'Following' })).toBeVisible();
  await expect(page.getByRole('link', { name: /saved in this browser only/ })).toBeVisible();
});

test('donor can reset a forgotten password', async ({ page }) => {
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

  const emailedLink = async () => {
    const outbox = await readFile('.email-outbox.jsonl', 'utf8').catch(() => '');
    const line = outbox.split('\n').find((entry) => entry.includes(email));
    return line && (JSON.parse(line) as { text: string }).text.match(/https?:\S+/)?.[0];
  };
  await expect.poll(emailedLink).toBeTruthy();
  const link = (await emailedLink())!;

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
