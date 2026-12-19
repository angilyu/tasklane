import { test, expect, type Page } from '@playwright/test';
import { resetServer, signIn } from './helpers';

const shot = (page: Page, name: string) => page.screenshot({ path: `docs/screenshots/${name}.png` });

test.beforeEach(async ({ page }) => {
  await resetServer(page);
  await signIn(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/0/home');
});

test('home', async ({ page }) => {
  await expect(page.getByRole('heading', { name: /Good (morning|afternoon|evening), Avery/ })).toBeVisible();
  await shot(page, 'home');
});

test('my tasks', async ({ page }) => {
  await page.goto('/0/my-tasks/list');
  await expect(page.getByRole('heading', { name: 'My tasks' })).toBeVisible();
  await shot(page, 'my-tasks');
});

test('project views', async ({ page }) => {
  await page.goto('/0/project/p_website/list');
  await expect(page.getByRole('grid', { name: 'Task list' })).toBeVisible();
  await shot(page, 'project-list');

  await page.goto('/0/project/p_launch/board');
  await expect(page.getByRole('region', { name: 'In progress' })).toBeVisible();
  await shot(page, 'project-board');

  await page.goto('/0/project/p_mobile/timeline');
  await expect(page.getByTestId('today-line')).toBeVisible();
  await shot(page, 'project-timeline');

  await page.goto('/0/project/p_content/calendar');
  await expect(page.getByRole('grid', { name: 'Calendar' })).toBeVisible();
  await shot(page, 'project-calendar');

  await page.goto('/0/project/p_website/overview');
  await expect(page.getByRole('heading', { name: 'Project overview' })).toBeVisible();
  await shot(page, 'project-overview');

  await page.goto('/0/project/p_launch/dashboard');
  await expect(page.getByText('Incomplete tasks by section')).toBeVisible();
  await shot(page, 'project-dashboard');
});

test('task pane', async ({ page }) => {
  await page.goto('/0/project/p_website/list');
  const row = page.locator('[data-task-row]').filter({ has: page.locator('input[value="Finalize sitemap and navigation"]') });
  await row.hover();
  await row.getByRole('button', { name: /Open details/ }).click();
  await expect(page.getByTestId('task-pane')).toBeVisible();
  await page.waitForTimeout(300);
  await shot(page, 'task-pane');
});

test('teammates online', async ({ browser, page }) => {
  const other = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const maya = await other.newPage();
  await signIn(maya, 'maya@tasklane.dev');
  await maya.goto('/0/project/p_launch/board');
  await page.goto('/0/project/p_launch/board');
  await expect(page.getByTestId('online-members')).toBeVisible();
  // Maya moves a card; Avery's board updates live.
  await maya.getByRole('article', { name: 'Localization plan' }).getByRole('button', { name: /Actions for/ }).click();
  await maya.getByRole('menuitem', { name: 'In progress' }).click();
  await expect(page.getByRole('region', { name: 'In progress' }).getByRole('article', { name: 'Localization plan' })).toBeVisible();
  await shot(page, 'collaboration');
  await other.close();
});

test('sign in', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto('/login');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await shot(page, 'sign-in');
  await context.close();
});

test('inbox', async ({ page }) => {
  await page.goto('/0/inbox');
  await expect(page.getByRole('list', { name: 'Notifications' })).toBeVisible();
  await shot(page, 'inbox');
});
