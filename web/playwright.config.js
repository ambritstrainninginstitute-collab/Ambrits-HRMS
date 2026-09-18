// @ts-check
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  globalSetup: './tests/helpers/global-setup.js',
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [['html', { open: 'never' }], ['list']],
  timeout: 60_000,
  expect: { timeout: 10_000 },

  use: {
    // Localhost by default, backed by the Firestore/Auth emulator. Hitting the
    // client's live deployment requires an explicit PW_TARGET=prod — these
    // specs submit real leave requests and punches, so the default must never
    // be production.
    baseURL:
      process.env.PW_TARGET === 'prod'
        ? 'https://ambrits-attendance.web.app'
        : process.env.TEST_BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
