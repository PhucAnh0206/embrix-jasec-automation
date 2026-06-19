import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import * as Timeouts from './helpers/timeouts.helper';

dotenv.config();

// Clear logs if configured, and ensure we only run this once in the main test runner process
if (!process.env.TEST_WORKER_INDEX && process.env.CLEAN_LOGS_ON_START === 'true') {
  const dir = path.join(process.cwd(), 'test-results', 'logs');
  if (fs.existsSync(dir)) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      try {
        fs.unlinkSync(path.join(dir, file));
      } catch (err) {
        console.error(`Failed to delete log file ${file}:`, err);
      }
    }
  }
}

const ENV = process.env.TEST_ENV ?? 'jasec-dev';

const BASE_URLS: Record<string, string> = {
  'jasec-dev': 'https://core-ui.jasec-dev.embrix.org/',
};

const baseURL = process.env.EMBRIX_BASE_URL ?? BASE_URLS[ENV] ?? BASE_URLS['jasec-dev'];

export default defineConfig({
  testDir: './tests',

  /* Run tests in each file sequentially — Embrix tests share state (accounts, orders) */
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,

  /* Timeouts */
  timeout: 600_000,
  expect: { timeout: Timeouts.LONG_WAIT },

  /* Reporters */
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    ['list'],
  ],

  /* Shared settings for all projects */
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'on',
    actionTimeout: Timeouts.LONG_WAIT,
    navigationTimeout: Timeouts.EXTRA_LONG_WAIT,
    launchOptions: {
      args: ['--disable-web-security'],
      // Add a per-action delay (in ms) for demo recording, e.g.:
      //   $env:SLOW_MO=500; npm run test:tc-c01
      // Default 0 → full speed; bump to 300-800 ms for natural-looking video.
      slowMo: process.env.SLOW_MO ? Number(process.env.SLOW_MO) : 0,
    },
  },

  projects: [
    // ── Auth Setup: Login once, save storageState ──────────────────────
    {
      name: 'setup',
      testMatch: '**/auth.setup.ts',
      use: { ...devices['Desktop Chrome'] },
    },

    // ── Smoke Tests: Quick health-check (no auth dependency) ───────────
    {
      name: 'smoke',
      testMatch: '**/smoke/*.spec.ts',
      use: { ...devices['Desktop Chrome'] },
    },

    // ── Regression: Jasec scenarios (reuse saved session) ─────────────
    {
      name: 'regression',
      testMatch: [
        '**/regression/jasec/*.spec.ts'
      ],
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/user.json',
      },
    },
  ],
});
