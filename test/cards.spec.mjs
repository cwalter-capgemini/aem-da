import { test, expect } from '@playwright/test';

// Cases come from the library page /library/blocks/cards (preview only).
const PAGE = '/library/blocks/cards';

const section = (page, title) => page.locator('main > .section').filter({
  has: page.getByRole('heading', { level: 2, name: title, exact: true }),
});
const cards = (page, title) => section(page, title).locator('.cards > ul > li');

test.beforeEach(async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('.cards[data-block-status="loaded"]').first()).toBeVisible();
});

test.describe('cards: clickable when the card has one plain link (#6)', () => {
  const expected = {
    'Default: six text cards': [0, 0, 0, 0, 0, 0],
    'One link': [1, 0, 1],
    'Two links': [0, 0, 1],
    'Link in heading': [1, 0],
    'Bold link (button)': [0, 0],
  };

  for (const [title, pattern] of Object.entries(expected)) {
    test(`linked cards in "${title}"`, async ({ page }) => {
      const items = cards(page, title);
      await expect(items).toHaveCount(pattern.length);
      for (const [i, linked] of pattern.entries()) {
        const card = items.nth(i);
        if (linked) await expect(card).toHaveClass(/cards-card-linked/);
        else await expect(card).not.toHaveClass(/cards-card-linked/);
      }
    });
  }

  test('click on the card body follows the link', async ({ page }) => {
    const card = cards(page, 'One link').first();
    const href = await card.locator('a').getAttribute('href');
    await card.locator('h3').click();
    await expect(page).toHaveURL(new URL(href, page.url()).href);
  });

  test('selecting text does not navigate', async ({ page }) => {
    const card = cards(page, 'One link').first();
    const text = card.locator('p').first();
    const box = await text.boundingBox();
    // Drag along the first line. The middle of a two-line paragraph is the wrap point,
    // where the start and end of the drag map to the same text position.
    const y = box.y + Math.min(10, box.height / 2);
    await page.mouse.move(box.x + 2, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 2, y, { steps: 5 });
    await page.mouse.up();
    expect(await page.evaluate(() => window.getSelection().toString().length)).toBeGreaterThan(0);
    await page.waitForTimeout(300);
    await expect(page).toHaveURL(/\/library\/blocks\/cards$/);
  });

  test('modifier click opens a new tab', async ({ page, context }) => {
    const card = cards(page, 'One link').first();
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      card.locator('h3').click({ modifiers: ['ControlOrMeta'] }),
    ]);
    expect(popup).toBeTruthy();
    await expect(page).toHaveURL(/\/library\/blocks\/cards$/);
  });

  test('keyboard focus outlines the whole card', async ({ page }) => {
    const card = cards(page, 'One link').first();
    const link = card.locator('a');
    // Tab through the page like a keyboard user until the card's link has focus.
    let reached = false;
    for (let i = 0; i < 60 && !reached; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await page.keyboard.press('Tab');
      // eslint-disable-next-line no-await-in-loop
      reached = await link.evaluate((a) => document.activeElement === a);
    }
    expect(reached).toBe(true);
    await expect(link).toBeFocused();
    await expect(card).toHaveCSS('outline-style', 'solid');
    await expect(card).toHaveCSS('outline-color', 'rgb(59, 99, 251)');
  });

  test('hover shows pointer and link-colored border only on linked cards', async ({ page }) => {
    const linked = cards(page, 'One link').nth(0);
    const unlinked = cards(page, 'One link').nth(1);
    await expect(linked).toHaveCSS('cursor', 'pointer');
    await expect(unlinked).toHaveCSS('cursor', 'auto');
    await linked.hover();
    await expect(linked).toHaveCSS('border-top-color', 'rgb(59, 99, 251)');
  });

  test('no extra focusable elements or ARIA on cards', async ({ page }) => {
    const card = cards(page, 'One link').first();
    await expect(card.locator('[tabindex], [role], [aria-label]')).toHaveCount(0);
    await expect(card).not.toHaveAttribute('tabindex');
    await expect(card).not.toHaveAttribute('role');
  });
});

// Grid shape [columns, rows] from the cards' positions on screen.
const gridShape = async (items) => {
  const boxes = await items.evaluateAll((els) => els.map((el) => {
    const r = el.getBoundingClientRect();
    return [Math.round(r.left), Math.round(r.top)];
  }));
  return [new Set(boxes.map(([x]) => x)).size, new Set(boxes.map(([, y]) => y)).size];
};

test.describe('cards: column count follows the viewport width (#2)', () => {
  const widths = [
    // [viewport width, { section: [columns, rows] }]
    [1280, { 'Default: six text cards': [3, 2], 'Four cards': [3, 2], 'Three cards': [3, 1] }],
    [1200, { 'Default: six text cards': [3, 2] }],
    [1199, { 'Default: six text cards': [2, 3] }],
    [900, { 'Default: six text cards': [2, 3], 'Four cards': [2, 2] }],
    [600, { 'Default: six text cards': [2, 3] }],
    [599, { 'Default: six text cards': [1, 6] }],
    [400, { 'Default: six text cards': [1, 6], 'Single card': [1, 1] }],
  ];

  for (const [width, expected] of widths) {
    test.describe(`at ${width}px`, () => {
      test.use({ viewport: { width, height: 900 } });

      for (const [title, shape] of Object.entries(expected)) {
        test(`"${title}" shows ${shape[0]} x ${shape[1]}`, async ({ page }) => {
          expect(await gridShape(cards(page, title))).toEqual(shape);
        });
      }
    });
  }
});
