import { test, expect, routeSiteToken } from './fixtures.mjs';

// The page the suite runs against (preview only).
const PAGE = '/library/blocks/cards';
const OTHER = 'https://example.com/';

test('site token goes to the preview host only (#19)', async ({ page, context, baseURL }) => {
  const token = process.env.AEM_SITE_TOKEN;
  const previewHost = new URL(baseURL).host;
  const seen = {};

  // Rebuild the routes so a recorder runs after the token route: routes run in reverse
  // order of registration, and route.fallback passes the added header on to the recorder.
  await context.unrouteAll();
  await context.route('**/*', async (route, request) => {
    const { host, pathname } = new URL(request.url());
    const { authorization } = request.headers();
    if (host === new URL(OTHER).host) {
      seen.other = { authorization };
      // Answered here, so the test does not depend on that site.
      await route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: 'ok' });
      return;
    }
    if (host === previewHost && pathname === PAGE) seen.preview = { authorization };
    await route.fallback();
  });
  await routeSiteToken(context, baseURL, token);

  await page.goto(PAGE);
  const status = await page.evaluate((url) => fetch(url).then((r) => r.status), OTHER);
  expect(status).toBe(200);

  expect(seen.preview, 'the preview-host request was recorded').toBeTruthy();
  expect(seen.other, 'the other-host request was recorded').toBeTruthy();
  // Compare inside the test, so no message or report prints the token value.
  if (token) {
    expect(seen.preview.authorization === `token ${token}`, 'preview host gets the site token').toBe(true);
  } else {
    expect(seen.preview.authorization === undefined, 'no authorization header without AEM_SITE_TOKEN').toBe(true);
  }
  expect(seen.other.authorization === undefined, 'other host gets no authorization header').toBe(true);
});
