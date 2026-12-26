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

/**
 * Gives every submission the same timestamp, and so the same donation tag. Setting the hidden input
 * instead would race with hydration, which restores the input's rendered value.
 */
async function fixDonationTimestamp(page: Page, timestamp: string) {
  await page.addInitScript((value) => {
    document.addEventListener('formdata', (event) => event.formData.set('timestamp', value));
  }, timestamp);
}

async function donate(page: Page, checkout: Checkout) {
  await page.goto(checkout.path);
  const button = page.getByRole('button', { name: checkout.submit, exact: true }).first();
  await button.click();
  return page.locator('form').filter({ has: button });
}

for (const checkout of checkouts) {
  test(`${checkout.name} shows the donor why a donation failed`, async ({ page }) => {
    // Leaving a page while `next dev` is optimizing an image can hang every later request for it,
    // and hung images use up the browser's connections. This test does not need images.
    await page.route('**/_next/image**', (route) => route.abort());
    await fixDonationTimestamp(page, new Date().toISOString());

    await donate(page, checkout);
    await expect(page).toHaveURL(/\/receipt\/[^/]+$/);

    const form = await donate(page, checkout);
    await expect(form.getByRole('status')).toHaveText(DUPLICATE_MESSAGE);
    await expect(form.getByRole('status')).toBeInViewport();
    await expect(form.getByRole('button').first()).toBeEnabled();
  });
}
