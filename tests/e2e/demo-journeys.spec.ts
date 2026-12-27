import { expect, type Page } from '@playwright/test';
import { test } from '@/tests/e2e/visitor';

type Journey = {
  name: string;
  path: string;
  /** The journey's title on the demo home page and on its receipt. */
  title: string;
  /** What only this presentation shows the donor before they pay. */
  checkout: (page: Page) => Promise<void>;
  submit: string;
  /** Lines that this presentation prints on its receipt. */
  receipt: string[];
  /** Read back from the recorded donation, so a journey wired to the wrong records fails. */
  tracking: { summary: string; partner: string; charity: string };
};

const journeys: Journey[] = [
  {
    name: 'Besco',
    path: '/besco',
    title: 'Cause marketing',
    checkout: async (page) => {
      await expect(page.getByRole('heading', { name: 'Besco' })).toBeVisible();
      await expect(page.getByText('Verdant Drinking Water')).toBeVisible();
      await expect(page.getByText('Hopewell Campaign')).toBeVisible();
      await expect(page.getByText('SST (8%) 1.03', { exact: true })).toBeVisible();
    },
    submit: 'Pay RM 13.90',
    receipt: [
      'Besco Sri Alam',
      'Breadwinner Loaf4.49',
      "Bigg's Butter4.19",
      'Verdant Drinking Water4.19',
      'SST (8%) 1.03',
      'Total 13.90',
      'Donation from Verdant 1.00',
    ],
    tracking: {
      summary: 'RM 1.00→Hopewell',
      partner: 'Verdant Water',
      charity: 'Watergate Foundation',
    },
  },
  {
    name: 'Melodies',
    path: '/melodies',
    title: 'Online campaign',
    checkout: async (page) => {
      await expect(page.getByRole('heading', { name: 'Melodies For Meals' })).toBeVisible();
      await expect(page.getByText('1 Charity Gala Seat RM 150.00')).toBeVisible();
      await expect(page.getByText('SST (8%) RM 12.00', { exact: true })).toBeVisible();
      await expect(page.getByText('Total RM 162.00', { exact: true })).toBeVisible();
    },
    submit: 'Make payment',
    receipt: ['Table 90', 'Melodies for Meals', 'Charity Gala', 'StarHill Banquet KL'],
    tracking: {
      summary: 'RM 75.00→Charity Gala',
      partner: 'Melodies for Meals',
      charity: 'KL Orchestra',
    },
  },
  {
    name: 'AirMalaysia',
    path: '/airmalaysia',
    title: 'Membership points',
    checkout: async (page) => {
      // The donation is offered over the boarding pass. A donor can dismiss it and come back to it.
      const offer = page.getByRole('dialog');
      await expect(offer.getByText('771 airmiles.')).toBeVisible();
      // The offer is already open in the served page, so an early click can come before hydration.
      await expect(async () => {
        await offer
          .getByRole('button', { name: 'Close' })
          .click({ position: { x: 10, y: 10 }, timeout: 1_000 });
        await expect(offer).toBeHidden({ timeout: 1_000 });
      }).toPass({ timeout: 15_000 });
      await expect(page.getByRole('heading', { name: 'Boarding pass' })).toBeVisible();
      await expect(page.getByText('SST (8%) 57.11', { exact: true })).toBeVisible();
      await expect(page.getByText('Total 771.00', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Checkout' }).click();
      await expect(offer).toBeVisible();
    },
    submit: 'Donate',
    receipt: ['AirMalaysia Receipt', 'Point donationRM7.71', '771 points @ RM 0.01/point'],
    tracking: {
      summary: 'RM 7.71→Breakfast School Program',
      partner: 'AirMalaysia',
      charity: 'Penang Orphanage',
    },
  },
  {
    name: 'Chris',
    path: '/chris',
    title: 'Casual fundraising',
    checkout: async (page) => {
      await expect(page.getByRole('heading', { name: 'Fun Run' })).toBeVisible();
      await expect(page.getByRole('definition').last()).toHaveText('RM 55.00');
    },
    submit: 'Pay',
    receipt: ['Half Marathon Runner 27', 'Fun Run', 'MAEPS Serdang'],
    tracking: {
      summary: 'RM 25.00→Fun Run',
      partner: 'Christopher Houdini',
      charity: 'Education Outreach',
    },
  },
];

async function expectReceipt(page: Page, journey: Journey, tag: string) {
  const receipt = page.getByRole('article');
  for (const line of journey.receipt) {
    await expect(receipt.getByText(line, { exact: true })).toBeVisible();
  }
  const link = receipt.getByRole('link', { name: tag, exact: true });
  await expect(link).toHaveAttribute('href', /\/donations\/[^/]+$/);
  const href = (await link.getAttribute('href'))!;
  expect(decodeURIComponent(new URL(href).pathname)).toBe(`/donations/${tag}`);
}

/**
 * Checks the files behind the page's images. Each journey names its own, so a missing one is a
 * breakage, but `next dev` optimizing them can stall the page, so they are not rendered.
 */
async function expectImageFiles(page: Page, minimum = 1) {
  const sources = await page
    .locator('img[src*="/_next/image"]')
    .evaluateAll((images) => [
      ...new Set(
        images.map((image) => new URL((image as HTMLImageElement).src).searchParams.get('url')!),
      ),
    ]);
  expect(sources.length).toBeGreaterThanOrEqual(minimum);
  for (const source of sources) {
    // A connection kept from an earlier check may be closed by the server just as this one uses it.
    const response = await page.request.head(source, { headers: { connection: 'close' } });
    expect(response.status(), source).toBe(200);
  }
}

for (const journey of journeys) {
  test(`${journey.name} takes a donor from entry to receipt, printout and tracking`, async ({
    page,
  }) => {
    await page.route('**/_next/image**', (route) => route.abort());

    await page.goto('/');
    const entry = page.getByRole('listitem').filter({ hasText: journey.title });
    await entry.getByText(journey.title, { exact: true }).click();
    await entry.getByRole('link', { name: 'Start demo' }).click();
    await expect(page).toHaveURL(journey.path);

    await journey.checkout(page);
    // AirMalaysia's checkout has no pictures.
    await expectImageFiles(page, 0);
    await page.getByRole('button', { name: journey.submit, exact: true }).click();

    await expect(page).toHaveURL(new RegExp(`${journey.path}/receipt/[^/]+$`));
    const receiptUrl = page.url();
    const tag = decodeURIComponent(receiptUrl.split('/').pop()!);
    await expect(page.getByRole('heading', { name: journey.title })).toBeVisible();
    await expectReceipt(page, journey, tag);
    await expectImageFiles(page);

    await page.goto(receiptUrl.replace('/receipt/', '/print/'));
    await expectReceipt(page, journey, tag);

    await page.goto(receiptUrl);
    await page.getByRole('link', { name: 'View tracking' }).click();
    await expect(page).toHaveURL((url) => decodeURIComponent(url.pathname) === `/donations/${tag}`);
    const { summary, partner, charity } = journey.tracking;
    await expect(page.getByText(summary, { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: `${partner} Partner` })).toBeVisible();
    await expect(page.getByRole('link', { name: `${charity} Charity` })).toBeVisible();
    // The campaign's picture and both logos.
    await expectImageFiles(page, 3);
  });
}

test('Campaign pages ask only for pictures that exist', async ({ page }) => {
  await page.route('**/_next/image**', (route) => route.abort());

  await page.goto('/campaigns');
  await expectImageFiles(page);
  await page.goto('/campaigns/hopewell');
  await expectImageFiles(page);
});

for (const { device, width, edge } of [
  { device: 'phones', width: 390, edge: 'top' },
  { device: 'tablets', width: 820, edge: 'top' },
  { device: 'desktops', width: 1280, edge: 'left' },
] as const) {
  test(`Besco's note is not covered by its arrow on ${device}`, async ({ page }) => {
    await page.route('**/_next/image**', (route) => route.abort());
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/besco');
    const note = page.getByRole('complementary');
    const box = (await note.boundingBox())!;
    const arrow = (await note.locator('div').boundingBox())!;
    const words = await note.locator('p').evaluate((paragraph) => {
      const range = document.createRange();
      range.selectNodeContents(paragraph);
      return [...range.getClientRects()].map(({ left, right, top, bottom }) => ({
        left,
        right,
        top,
        bottom,
      }));
    });
    expect(words.length).toBeGreaterThan(0);
    for (const line of words) {
      const apart =
        arrow.x + arrow.width <= line.left ||
        arrow.x >= line.right ||
        arrow.y + arrow.height <= line.top ||
        arrow.y >= line.bottom;
      expect(apart).toBe(true);
    }
    // The arrow straddles the edge that faces the product.
    const centre =
      edge === 'top' ? arrow.y + arrow.height / 2 - box.y : arrow.x + arrow.width / 2 - box.x;
    expect(Math.abs(centre)).toBeLessThan(1);
  });
}
