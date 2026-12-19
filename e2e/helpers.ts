import { expect, type Browser, type Page } from '@playwright/test';

export const PASSWORD = 'tasklane-demo';

/** Restore the seeded demo workspace on the test server. */
export async function resetServer(page: Page) {
  const res = await page.request.post('/api/test/reset');
  expect(res.ok()).toBe(true);
}

export async function signIn(page: Page, email = 'avery@tasklane.dev') {
  const res = await page.request.post('/api/login', { data: { email, password: PASSWORD } });
  expect(res.ok()).toBe(true);
}

/** Reset the workspace, sign in as Avery and open Home. */
export async function freshApp(page: Page) {
  await resetServer(page);
  await signIn(page);
  await page.goto('/0/home');
  await expect(page.getByRole('heading', { name: /Avery/ })).toBeVisible();
}

export async function openAs(browser: Browser, email: string, path: string) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await signIn(page, email);
  await page.goto(path);
  return page;
}
