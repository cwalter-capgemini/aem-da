import { test, expect } from './fixtures.mjs';

// Cases come from the library page /library/blocks/form (preview only).
const PAGE = '/library/blocks/form';
const FORMS_SERVICE = 'https://forms.adobe.com/adobe/forms/af/submit/**';

const section = (page, title) => page.locator('main > .section').filter({
  has: page.getByRole('heading', { level: 2, name: title, exact: true }),
});
const form = (page, title) => section(page, title).locator('.form form');

const VALID = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  phone: '+44 20 7946 0000',
  street: 'Main Street 1',
  city: 'London',
  country: 'United Kingdom',
};

async function fillFiberMax(f) {
  for (const [id, value] of Object.entries(VALID)) {
    // eslint-disable-next-line no-await-in-loop
    await f.locator(`#${id}`).fill(value);
  }
  await f.getByLabel('I agree to terms and conditions').check();
}

test.beforeEach(async ({ page }) => {
  await page.goto(PAGE);
  await expect(form(page, 'Fiber Max interest form')).toBeVisible();
});

test.describe('form: Fiber Max interest form (#22)', () => {
  test('three sections with legends, in order', async ({ page }) => {
    const legends = form(page, 'Fiber Max interest form').locator('fieldset.form-section > legend');
    await expect(legends).toHaveText(['Contact Info', 'Request Details', 'Consent']);
    const contact = form(page, 'Fiber Max interest form').locator('fieldset.form-section').first();
    await expect(contact.locator('input')).toHaveCount(7);
  });

  test('required fields carry the attribute and an asterisk', async ({ page }) => {
    const f = form(page, 'Fiber Max interest form');
    for (const id of Object.keys(VALID)) {
      // eslint-disable-next-line no-await-in-loop
      await expect(f.locator(`#${id}`)).toHaveAttribute('required', '');
      // eslint-disable-next-line no-await-in-loop
      await expect(f.locator(`label[for="${id}"]`)).toHaveAttribute('data-required', 'true');
    }
    const asterisk = await f.locator('label[for="firstName"]').evaluate((l) => getComputedStyle(l, '::after').content);
    expect(asterisk).toBe('"*"');
  });

  test('empty submit sends nothing and marks the first empty field', async ({ page }) => {
    let posted = false;
    await page.route(FORMS_SERVICE, (route) => { posted = true; return route.fulfill({ status: 201 }); });
    const f = form(page, 'Fiber Max interest form');
    await f.getByRole('button', { name: 'Submit' }).click();
    await expect(f.locator('#firstName')).toBeFocused();
    await expect(f.locator('#firstName')).toHaveAttribute('aria-invalid', 'true');
    expect(await f.locator('#firstName').evaluate((i) => i.validationMessage)).not.toBe('');
    expect(posted).toBe(false);
  });

  test('email and tel types, hint below the label', async ({ page }) => {
    const f = form(page, 'Fiber Max interest form');
    await expect(f.locator('#email')).toHaveAttribute('type', 'email');
    const phone = f.locator('#phone');
    await expect(phone).toHaveAttribute('type', 'tel');
    await expect(phone).toHaveAttribute('aria-describedby', 'phone-help');
    await expect(f.locator('#phone-help')).toHaveText('Include country code');
    const order = await phone.evaluate((i) => [...i.parentElement.children].map((c) => c.tagName));
    expect(order).toEqual(['LABEL', 'P', 'INPUT']);
  });

  test('customer type is a radio group, Personal by default', async ({ page }) => {
    const group = form(page, 'Fiber Max interest form').locator('fieldset.radio-field');
    await expect(group.locator('legend')).toHaveText('Customer Type');
    const personal = group.getByLabel('Personal');
    const business = group.getByLabel('Business');
    await expect(personal).toBeChecked();
    await business.check();
    await expect(business).toBeChecked();
    await expect(personal).not.toBeChecked();
  });

  test('every input has a linked label', async ({ page }) => {
    const ids = await form(page, 'Fiber Max interest form').locator('input').evaluateAll((inputs) => inputs
      .filter((i) => !i.labels || i.labels.length === 0).map((i) => i.id));
    expect(ids).toEqual([]);
  });

  test('keyboard only: tab through, select, submit', async ({ page }) => {
    let body;
    await page.route(FORMS_SERVICE, (route) => {
      body = route.request().postDataJSON();
      return route.fulfill({ status: 201, body: '{}' });
    });
    const f = form(page, 'Fiber Max interest form');
    await f.locator('#firstName').focus();
    for (const value of Object.values(VALID)) {
      // eslint-disable-next-line no-await-in-loop
      await page.keyboard.type(value);
      // eslint-disable-next-line no-await-in-loop
      await page.keyboard.press('Tab');
    }
    await expect(f.getByLabel('Personal')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(f.getByLabel('Business')).toBeChecked();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(section(page, 'Fiber Max interest form').locator('.form-confirmation')).toBeVisible();
    expect(body.data).toMatchObject({ ...VALID, customerType: 'Business', terms: 'I agree to terms and conditions' });
  });

  test('success: button disabled while sending, thank-you replaces the form', async ({ page }) => {
    let release;
    const gate = new Promise((resolve) => { release = resolve; });
    let body;
    await page.route(FORMS_SERVICE, async (route) => {
      body = route.request().postDataJSON();
      await gate;
      await route.fulfill({ status: 201, body: '{}' });
    });
    const f = form(page, 'Fiber Max interest form');
    await fillFiberMax(f);
    const submit = f.getByRole('button', { name: 'Submit' });
    await submit.click();
    await expect(submit).toBeDisabled();
    release();
    const thanks = section(page, 'Fiber Max interest form').locator('.form-confirmation');
    await expect(thanks).toHaveText('Thank you! We have received your interest in Fiber Max and will be in touch soon.');
    await expect(thanks).toHaveAttribute('role', 'status');
    await expect(form(page, 'Fiber Max interest form')).toHaveCount(0);
    expect(body.data).toMatchObject({ ...VALID, customerType: 'Personal', terms: 'I agree to terms and conditions' });
  });
});

test.describe('form: submit states and edge cases (#22)', () => {
  test('failed submit shows the error and keeps the values', async ({ page }) => {
    const f = form(page, 'Failed submit');
    await fillFiberMax(f);
    await f.getByRole('button', { name: 'Submit' }).click();
    const error = f.locator('.form-error');
    await expect(error).toHaveText('Sorry, your request could not be sent. Please check your connection and try again.');
    await expect(error).toHaveAttribute('role', 'alert');
    await expect(f.locator('#email')).toHaveValue(VALID.email);
    await expect(f.getByRole('button', { name: 'Submit' })).toBeEnabled();
  });

  test('without sections: fields sit in the form, default messages', async ({ page }) => {
    const f = form(page, 'Without sections');
    await expect(f.locator('fieldset.form-section')).toHaveCount(0);
    await expect(f.locator('textarea#message')).toBeVisible();
    await f.locator('#name').fill('Ada');
    await f.locator('#email').fill('ada@example.com');
    await f.getByRole('button', { name: 'Send' }).click();
    await expect(f.locator('.form-error')).toHaveText('Sorry, your request could not be sent. Please try again.');
  });

  test('no submit link: error, no page reload', async ({ page }) => {
    const f = form(page, 'No submit link');
    await f.locator('#name').fill('Ada');
    await f.locator('#email').fill('ada@example.com');
    await f.getByRole('button', { name: 'Send' }).click();
    await expect(f.locator('.form-error')).toBeVisible();
    await expect(page).toHaveURL(/\/library\/blocks\/form$/);
  });

  test('missing form definition removes the block', async ({ page }) => {
    await expect(section(page, 'Missing form definition').locator('.form')).toHaveCount(0);
  });

  test('single column on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const f = form(page, 'Fiber Max interest form');
    const lefts = await f.locator('input[type="text"], input[type="email"], input[type="tel"]')
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
});
