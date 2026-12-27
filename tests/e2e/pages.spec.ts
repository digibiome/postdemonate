import { expect } from '@playwright/test';
import { test } from '@/tests/e2e/visitor';

test.beforeEach(async ({ page }) => {
  // `next dev` can stall on an optimized image when the browser leaves the page mid-load.
  await page.route('**/_next/image**', (route) => route.abort());
});

for (const path of ['/merchants/nope', '/charities/nope', '/campaigns/nope']) {
  test(`${path} shows the not found page`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByText('This page could not be found.')).toBeVisible();
  });
}

// The labels that only screen readers use.
for (const { path, list, link } of [
  { path: '/merchants', list: 'Merchants', link: 'Visit Merchant' },
  { path: '/charities', list: 'Charities', link: 'Visit Charity' },
  { path: '/campaigns', list: 'Campaigns', link: 'Visit Campaign' },
]) {
  test(`${path} labels its list, links and amounts correctly`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: list, exact: true })).toHaveCount(1);
    const links = page.getByRole('main').getByRole('link');
    expect(await links.count()).toBeGreaterThan(1);
    for (const name of await links.allTextContents()) expect(name).toBe(link);
    for (const label of await page.locator('dt').allTextContents()) {
      expect(label).toBe('Donation collected');
    }
  });
}

// One page for each kind of layout that sets the name; the donation does not need to exist.
for (const path of ['/', '/besco', '/campaigns', '/ack/none']) {
  test(`${path} names the home screen icon`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute(
      'content',
      'Postdonate',
    );
  });
}

// One page for each root layout; the donations and the report do not need to exist. Safari looks for
// the manifest in the head only.
for (const path of [
  '/',
  '/besco',
  '/besco/receipt/none',
  '/besco/print/none',
  '/campaigns',
  '/ack/none',
  '/ground',
]) {
  test(`${path} saves to the home screen as the whole demo, opening at its home page`, async ({
    page,
  }) => {
    await page.goto(path);
    const link = page.locator('head > link[rel="manifest"]');
    await expect(link).toHaveCount(1);
    const response = await page.request.get((await link.getAttribute('href')) ?? '');
    expect(response.ok()).toBe(true);
    expect(await response.json()).toMatchObject({
      id: '/',
      start_url: '/',
      scope: '/',
      display: 'standalone',
    });
  });
}

for (const path of ['/', '/donations']) {
  test(`${path} has a menu that tells screen readers whether it is open`, async ({ page }) => {
    await page.goto(path);
    const button = page.getByRole('button', { name: 'Menu', exact: true });
    const ledger = page.getByRole('link', { name: 'Trustee ledger' });
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    // Closed, its links are out of reach for screen readers and the keyboard.
    await expect(ledger).toHaveCount(0);
    await button.click();
    await expect(page.getByRole('button', { name: 'Close', exact: true })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await ledger.click();
    await expect(page).toHaveURL('/ledger');
  });
}

for (const path of [
  '/nope/receipt/tag',
  '/nope/print/tag',
  ...['mcgyver', 'airmalaysia', 'besco', 'melodies', 'chris'].flatMap((shop) => [
    `/${shop}/receipt/no-such-donation`,
    `/${shop}/print/no-such-donation`,
  ]),
]) {
  test(`${path} shows the not found page`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByText('This page could not be found.')).toBeVisible();
  });
}
