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

test('one visitor reaching the session limit does not block another', async ({ request }) => {
  test.skip(process.env.E2E_SERVER !== 'production', '`pnpm dev` has no limit.');

  const visit = async (address: string, extra: Record<string, string> = {}) => {
    const response = await request.get('/api/auth/get-session', {
      headers: { 'x-forwarded-for': address, ...extra },
    });
    return response.status();
  };
  const [first, second] = ['198.51.100.1', '198.51.100.2'];

  // A made-up address in another header must not buy more requests.
  const statuses: number[] = [];
  for (let count = 0; count < 101; count += 1) {
    statuses.push(await visit(first, { 'cf-connecting-ip': `203.0.113.${count}` }));
  }
  expect(statuses.slice(0, 100).every((status) => status === 200)).toBe(true);
  expect(statuses[100]).toBe(429);
  expect(await visit(second)).toBe(200);
});
