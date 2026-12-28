import 'dotenv/config';
import { expect } from '@playwright/test';
import { Client } from 'pg';
import { test } from '@/tests/e2e/visitor';

// `pnpm dev` with GROUND_ENABLED=true (playwright.config.ts): open, with no shared-data warning.
test('staff take a new donation to the charity from /ground', { tag: '@dev' }, async ({ page }) => {
  await page.goto('/ground');
  await expect(page.getByRole('heading', { name: 'Staff controls' })).toBeVisible();
  await expect(page.getByText('Shared environment')).toHaveCount(0);

  await page.getByLabel('Demo and amount').selectOption({ index: 0 });
  await page.getByRole('button', { name: 'Make a donation' }).click();
  await expect(page).toHaveURL(/\/ground\?donation=/);
  const done = page.locator('[data-stage][data-done="true"]');
  await expect(done).toHaveCount(1);

  await page.getByRole('button', { name: 'Next: Acknowledgement closed' }).click();
  await expect(done).toHaveCount(2);
  await expect(page.getByText('Done: Acknowledgement closed.')).toBeVisible();

  await page.getByRole('button', { name: 'Run the rest' }).click();
  await expect(page.getByText('This donation has reached the charity.')).toBeVisible();
  await expect(done).toHaveCount(8);

  const tracking = page.getByRole('link', { name: 'Tracking' });
  await page.goto((await tracking.getAttribute('href'))!);
  await expect(page.getByText('Donation delivered')).toBeVisible();

  // Reconciliation tags contain colons, which reach the report pages percent-encoded.
  const timelineLink = page.locator('a[href^="/rec/"]').last();
  const href = (await timelineLink.getAttribute('href'))!;
  const tag = decodeURIComponent(new URL(href, page.url()).pathname.split('/').pop()!);
  expect(tag).toContain(':');
  const expectReport = async () => {
    await expect(page.getByRole('heading', { name: 'Reconciliation report' })).toBeVisible();
    await expect(page.getByText(tag, { exact: true })).toBeVisible();
    await expect(page).toHaveTitle(`${tag} | Reconciliation report`);
  };
  await page.goto(href);
  await expectReport();

  for (const old of ['prc', 'rrc']) {
    await page.goto(href.replace('/rec/', `/${old}/`));
    await expect(page).toHaveURL(/\/rec\//);
    await expectReport();
  }

  await page.goto('/ledger');
  await page.getByRole('link', { name: tag, exact: true }).first().click();
  await expect(page).toHaveURL(/\/rec\//);
  await expectReport();
});

test('staff add a single job and finish it', { tag: '@dev' }, async ({ page }) => {
  await page.goto('/ground');
  await page.getByLabel('Job', { exact: true }).selectOption('simulate-trustee-settlement:1');
  await page.getByRole('button', { name: 'Add job' }).click();
  const added = page.getByText(/^Added sj-v1-outbound-1-\d+/);
  await expect(added).toBeVisible();
  const jobId = /sj-v1-outbound-1-\d+/.exec((await added.textContent())!)![0];

  const job = page.getByRole('listitem').filter({ hasText: jobId });
  await job.getByRole('button', { name: 'Run step: prepare' }).click();
  await expect(job.getByRole('button', { name: 'Run step: execute' })).toBeVisible();
  await job.getByRole('button', { name: 'Finish' }).click();
  await expect(job.getByText('completed, by hand')).toBeVisible();
  await expect(job.getByRole('button')).toHaveCount(0);
});

test('staff turn the scheduled jobs off and on again', { tag: '@dev' }, async ({ page }) => {
  await page.goto('/ground');
  await page.getByRole('button', { name: 'Turn scheduled jobs off' }).click();
  await expect(page.getByRole('heading', { name: 'Scheduled jobs: off' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Turn scheduled jobs on' }).click();
  await expect(page.getByRole('heading', { name: 'Scheduled jobs: on' })).toBeVisible();
});

/** What `pnpm staff add` does, but keeping the password, because a build cannot write emails to a file. */
async function makeStaff(email: string) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rowCount } = await client.query(
      'UPDATE "User" SET "isStaff" = true WHERE "email" = $1',
      [email],
    );
    expect(rowCount).toBe(1);
  } finally {
    await client.end();
  }
}

// `pnpm dev` opens /ground to everyone, so this one runs only against the build.
test('only staff accounts open /ground on a deployed site', async ({ page }) => {
  test.skip(process.env.E2E_SERVER !== 'production', 'needs the production build');
  const email = `staff-${crypto.randomUUID()}@example.test`;
  const password = 'a password for staff';
  const signIn = async () => {
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
  };

  await page.goto('/ground');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Make a donation' })).toHaveCount(0);

  await page.goto('/activate');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/donations$/);

  await page.goto('/ground');
  const refused = page.getByText(`${email} does not have staff access`);
  await expect(refused).toBeVisible();
  // The same answer comes back, so wait for the page to load again before looking.
  const reloaded = page.waitForEvent('load');
  await signIn();
  await reloaded;
  await expect(refused).toBeVisible();
  await expect(page.getByRole('button', { name: 'Make a donation' })).toHaveCount(0);

  await makeStaff(email);
  await signIn();
  await expect(page.getByRole('button', { name: 'Make a donation' })).toBeVisible();
  await expect(page.getByText('Shared environment')).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await page.goto('/ground');
  await expect(page.getByRole('button', { name: 'Make a donation' })).toHaveCount(0);
});
