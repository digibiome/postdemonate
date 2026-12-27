import { expect, type Page } from '@playwright/test';
import { test } from '@/tests/e2e/visitor';

const AMOUNT_MESSAGE = 'Invalid donation amount.';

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
 * Sends an amount that no demo offers. Setting the input instead would race with hydration, which
 * restores its rendered value.
 */
async function spoilAmount(page: Page) {
  await page.addInitScript(() => {
    document.addEventListener('formdata', (event) => event.formData.set('amount', '1'));
  });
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
    await spoilAmount(page);

    const form = await donate(page, checkout);
    await expect(form.getByRole('status')).toHaveText(AMOUNT_MESSAGE);
    await expect(form.getByRole('status')).toBeInViewport();
    await expect(form.getByRole('button').first()).toBeEnabled();
  });
}

for (const checkout of checkouts) {
  test(`${checkout.name} cannot be paid twice while the first payment is sending`, async ({
    page,
  }) => {
    await page.route('**/_next/image**', (route) => route.abort());
    await spoilAmount(page);
    let send = () => {};
    const held = new Promise<void>((resolve) => (send = resolve));
    await page.route('**/*', async (route) => {
      if (route.request().method() === 'POST') await held;
      await route.fallback();
    });

    const form = await donate(page, checkout);
    const buttons = page.locator('button[name="amount"]');
    await expect(buttons.first()).toBeDisabled();
    send();
    await expect(page.getByText(AMOUNT_MESSAGE)).toBeVisible();
    await expect(form.getByRole('button').first()).toBeEnabled();
  });
}
