import { expect } from '@playwright/test';
import { test } from '@/tests/e2e/visitor';

test('the payment failure examples can be read step by step', async ({ page }) => {
  await page.goto('/cases');
  const cases = page.getByRole('main').getByRole('listitem').getByRole('link');
  await expect(cases).toHaveCount(3);

  await cases.filter({ hasText: 'Underpayment timeout' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Underpayment timeout');
  await expect(page.getByRole('heading', { name: 'Donation status: Delayed' })).toBeVisible();
  await page.getByRole('link', { name: '2. Timed out' }).click();
  await expect(page.getByRole('heading', { name: 'Donation status: Redirecting' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'RM 16.66' })).toHaveCount(1);
});

for (const path of ['/cases/nope', '/cases/toString']) {
  test(`${path} shows the not found page`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
  });
}
