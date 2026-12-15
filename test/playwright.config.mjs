import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  retries: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    // Site authentication: test/fixtures.mjs sends AEM_SITE_TOKEN to the preview host only.
    // Do not use extraHTTPHeaders for it: Playwright adds those to requests on every host.
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
