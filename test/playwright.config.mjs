import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  retries: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    // Site authentication: the preview needs the site token on every request.
    extraHTTPHeaders: process.env.AEM_SITE_TOKEN
      ? { authorization: `token ${process.env.AEM_SITE_TOKEN}` }
      : {},
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
