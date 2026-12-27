import { defineConfig, devices } from '@playwright/test';

// `pnpm test:e2e:production` runs against an existing `pnpm build`. CI does this because `next dev`
// grows past 6 GB of memory over the whole suite, more than a small CI runner can spare.
const production = process.env.E2E_SERVER === 'production';

export default defineConfig({
  testDir: './tests/e2e',
  // Local delivery and the open staff controls exist only in development, so @dev tests need `pnpm dev`.
  grepInvert: production ? /@dev/ : undefined,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  // A cold `next dev` compiles routes and workflow bundles on first request; CI runners are slow.
  timeout: process.env.CI ? 120_000 : 60_000,
  expect: { timeout: process.env.CI ? 30_000 : 15_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        // Firefox opens a list of remembered entries just after a test fills in a field, and a
        // press outside an open list only closes it. The button then never gets the click.
        launchOptions: { firefoxUserPrefs: { 'browser.formfill.enable': false } },
      },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
  webServer: {
    command: production ? 'pnpm start' : 'pnpm dev',
    url: 'http://localhost:3000',
    // A dev server left running must not stand in for the production build.
    reuseExistingServer: !process.env.CI && !production,
    timeout: 120_000,
    env: {
      PUSH_DELIVERY: 'local',
      EMAIL_DELIVERY: 'local',
      GROUND_ENABLED: 'true',
      // A throwaway public key: tests stub the subscription and never reach a push service.
      VAPID_PUBLIC_KEY:
        'BNbxGYNMhEIi9zrneh7mqV4oUanjLUK3m-mYZBc62frMKrEoMk88r3Lk596T0ck9xlT-aok0fO1KXBLV4-XqxYM',
    },
  },
});
