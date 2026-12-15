import { test as base, expect } from '@playwright/test';

/**
 * Adds the AEM site token to requests for the preview host (the host of baseURL) only.
 * Fonts, images, analytics or embeds on other hosts never see it.
 * Uses route.fallback, so handlers registered before this one see the header too.
 * @param {import('@playwright/test').BrowserContext} context
 * @param {string} baseURL
 * @param {string} [token]
 */
export async function routeSiteToken(context, baseURL, token = process.env.AEM_SITE_TOKEN) {
  if (!token) return;
  const previewHost = new URL(baseURL).host;
  await context.route((url) => url.host === previewHost, async (route, request) => {
    await route.fallback({ headers: { ...request.headers(), authorization: `token ${token}` } });
  });
}

// Context-level, so popups (new tabs) get the same routing as the page.
export const test = base.extend({
  context: async ({ context, baseURL }, use) => {
    await routeSiteToken(context, baseURL);
    await use(context);
  },
});

export { expect };
