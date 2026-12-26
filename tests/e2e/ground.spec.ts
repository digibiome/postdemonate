import { expect, test } from '@playwright/test';

// `pnpm dev` with GROUND_ENABLED=true (playwright.config.ts): open, with no shared-data warning.
test('staff take a new donation to the charity from /ground', async ({ page }) => {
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
});

test('staff add a single job and finish it', async ({ page }) => {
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
