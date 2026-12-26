import { expect, test, type Page } from '@playwright/test';

const DUPLICATE_MESSAGE = 'This donation has already been recorded.';

type Checkout = { name: string; path: string; submit: string };

const checkouts: Checkout[] = [
  { name: 'McGyver', path: '/mcgyver', submit: 'Round up RM0.08' },
  { name: 'Besco', path: '/besco', submit: 'Pay RM 13.90' },
  { name: 'Melodies', path: '/melodies', submit: 'Make payment' },
  { name: 'AirMalaysia', path: '/airmalaysia', submit: 'Donate' },
  { name: 'Chris', path: '/chris', submit: 'Pay' },
  { name: 'Skip to QR code', path: '/', submit: 'Skip to QR code' },
];

/** Submits with a fixed timestamp, so a second submission produces the same donation tag. */
async function donateAt(page: Page, checkout: Checkout, timestamp: string) {
  await page.goto(checkout.path);
  const button = page.getByRole('button', { name: checkout.submit, exact: true }).first();
  await expect(button).toBeVisible();
  const form = page.locator('form').filter({ has: button });
  await form.locator('input[name="timestamp"]').evaluate((input, value) => {
    (input as HTMLInputElement).value = value;
  }, timestamp);
  await button.click();
  return form;
}

for (const checkout of checkouts) {
  test(`${checkout.name} shows the donor why a donation failed`, async ({ page }) => {
    const timestamp = new Date().toISOString();

    await donateAt(page, checkout, timestamp);
    await expect(page).toHaveURL(/\/receipt\/[^/]+$/);

    const form = await donateAt(page, checkout, timestamp);
    await expect(form.getByRole('status')).toHaveText(DUPLICATE_MESSAGE);
    await expect(form.getByRole('status')).toBeInViewport();
    await expect(form.getByRole('button').first()).toBeEnabled();
  });
}
