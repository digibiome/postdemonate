import { expect } from '@playwright/test';
import { test } from '@/tests/e2e/visitor';

test.beforeEach(async ({ page }) => {
  // `next dev` can stall on an optimized image when the browser leaves the page mid-load.
  await page.route('**/_next/image**', (route) => route.abort());
});

// One page for each kind of layout; the report does not need to exist.
for (const path of ['/', '/mcgyver', '/campaigns', '/ack/none']) {
  test(`opening ${path} counts as a visit and does not create a profile`, async ({
    page,
    context,
  }) => {
    const visit = page.waitForResponse('**/api/auth/get-session');
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    expect((await visit).status()).toBe(200);
    expect(await context.cookies()).toEqual([]);
  });
}
