import { expect, test } from '@playwright/test';

test('donor can check out, inspect tracking and reports, and start activation', async ({
  page,
}) => {
  await page.goto('/mcgyver');

  await page.getByRole('button', { name: 'Round up RM0.08' }).click();
  await expect(page).toHaveURL(/\/mcgyver\/receipt\/[^/]+$/);
  await expect(page.getByRole('link', { name: 'View tracking' })).toBeVisible();
  // The receipt's QR tracking link points at the configured demo host, not a hardcoded one.
  const tag = decodeURIComponent(page.url().split('/').pop()!);
  await expect(page.getByRole('link', { name: tag, exact: true }).first()).toHaveAttribute(
    'href',
    new RegExp(
      `^${(process.env.NEXT_PUBLIC_DEMO_URL ?? 'http://localhost:3000').replace(/\/+$/, '')}/donations/`,
    ),
  );

  await page.getByRole('link', { name: 'View tracking' }).click();
  await expect(page).toHaveURL(/\/donations\/[^/]+$/);
  await expect(page.getByRole('heading', { name: 'Tracking', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible();

  const auditReport = page.locator('a[href^="/ack/"]').first();
  await expect(auditReport).toBeVisible();
  const trackingUrl = page.url();
  await auditReport.click();
  await expect(page).toHaveURL(/\/ack\/ACK-[^/?]+/);

  await page.goto(trackingUrl);
  const activationLink = page.getByRole('link', {
    name: 'Get notified on the progress of this donation',
  });
  await expect(activationLink).toHaveAttribute('href', /\/activate\?.*followTag=/);
  const activationUrl = await activationLink.getAttribute('href');
  if (!activationUrl) throw new Error('Activation link is missing its destination');
  await page.goto(activationUrl);
  await expect(page).toHaveURL(/\/activate\?.*followTag=/);
  await expect(page.getByRole('heading', { name: 'Activate account' })).toBeVisible();
  await expect(page.getByLabel('WhatsApp number')).toBeVisible();
});

for (const { choice, donation, total } of [
  { choice: 'Round up RM0.08', donation: '0.08', total: '23.30' },
  { choice: 'RM1', donation: '1.00', total: '24.22' },
  { choice: 'RM5', donation: '5.00', total: '28.22' },
]) {
  test(`McGyver receipt and printout show the chosen ${choice} donation`, async ({ page }) => {
    await page.goto('/mcgyver');
    await page.getByRole('button', { name: choice, exact: true }).click();
    await expect(page).toHaveURL(/\/mcgyver\/receipt\/[^/]+$/);

    const receipt = page.getByRole('article');
    await expect(receipt.getByText(`Donation ${donation}`, { exact: true })).toBeVisible();
    await expect(receipt.getByText(`Total ${total}`, { exact: true })).toBeVisible();

    await page.goto(page.url().replace('/receipt/', '/print/'));
    await expect(receipt.getByText(`Donation ${donation}`, { exact: true })).toBeVisible();
    await expect(receipt.getByText(`Total ${total}`, { exact: true })).toBeVisible();
  });
}
