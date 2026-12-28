import { expect, type Page } from '@playwright/test';
import { test } from '@/tests/e2e/visitor';

const BLACK = [0, 0, 0];
const LIGHT = [231, 229, 228];

/** The colour painted behind the page's main content, as sRGB numbers. */
async function pageColour(page: Page) {
  return await page.locator('main').evaluate((main) => {
    let element: Element | null = main;
    let colour = '';
    while (element) {
      colour = getComputedStyle(element).backgroundColor;
      if (colour !== 'rgba(0, 0, 0, 0)') break;
      element = element.parentElement;
    }
    const context = document.createElement('canvas').getContext('2d')!;
    context.fillStyle = colour;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  });
}

test.beforeEach(async ({ page }) => {
  // `next dev` can stall on an optimized image when the browser leaves the page mid-load.
  await page.route('**/_next/image**', (route) => route.abort());
});

for (const path of [
  '/',
  '/mcgyver',
  '/besco',
  '/chris',
  '/melodies',
  '/airmalaysia',
  '/merchants',
  '/campaigns',
  '/charities',
  '/activate',
  '/reset-password',
  '/confirm-email',
  '/donations',
  '/ledger',
  '/terms',
]) {
  test(`${path} follows the device's light or dark setting`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    expect(await pageColour(page)).toEqual(BLACK);
    await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute(
      'content',
      '#000000',
    );
    // Changing the setting while the page is open needs no reload.
    await page.emulateMedia({ colorScheme: 'light' });
    expect(await pageColour(page)).toEqual(LIGHT);
  });
}

test('tracking, reports and printouts follow the setting, and print stays black on white', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/mcgyver');
  await page.getByRole('button', { name: 'Round up RM0.08' }).click();
  await expect(page).toHaveURL(/\/mcgyver\/receipt\/[^/]+$/);
  const receipt = page.url();
  const code = page.getByRole('article').locator('svg').first();
  // Light-on-dark codes fail in some scanners, so dark mode puts the code on a white tile.
  await expect(code).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(code).toHaveCSS('filter', 'invert(0)');

  await page.goto(receipt.replace('/mcgyver/receipt/', '/donations/'));
  expect(await pageColour(page)).toEqual(BLACK);
  const report = await page.locator('a[href^="/ack/"]').first().getAttribute('href');
  await page.goto(report!);
  expect(await pageColour(page)).toEqual(BLACK);
  await page.emulateMedia({ colorScheme: 'dark', media: 'print' });
  expect(await pageColour(page)).toEqual([255, 255, 255]);

  await page.goto(receipt.replace('/receipt/', '/print/'));
  const paper = page.locator('body');
  await expect(paper).toHaveCSS('color-scheme', 'light');
  const lightness = (property: 'color' | 'backgroundColor') =>
    paper.evaluate((body, name) => {
      const context = document.createElement('canvas').getContext('2d')!;
      context.fillStyle = getComputedStyle(body)[name];
      context.fillRect(0, 0, 1, 1);
      return Math.max(...context.getImageData(0, 0, 1, 1).data.slice(0, 3));
    }, property);
  expect(await lightness('color')).toBeLessThan(40);
  expect(await lightness('backgroundColor')).toBe(255);
});
