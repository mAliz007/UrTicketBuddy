/**
 * Playwright E2E configuration for UrTicketBuddy (UTB-20 / KAN-23).
 * Run with: npx playwright test --config=apps/web/e2e/playwright.config.ts
 */
export default {
  testDir: ".",
  timeout: 60_000,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173",
    trace: "on-first-retry",
    video: "retain-on-failure",
  },
};
