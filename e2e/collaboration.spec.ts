import { test, expect } from '@playwright/test';
import { openAs, resetServer, signIn } from './helpers';

test.beforeEach(async ({ page }) => {
  await resetServer(page);
});

test('two teammates see each other’s changes live', async ({ browser }) => {
  const avery = await openAs(browser, 'avery@tasklane.dev', '/0/project/p_website/list');
  const maya = await openAs(browser, 'maya@tasklane.dev', '/0/project/p_website/list');
  await expect(avery.getByRole('grid', { name: 'Task list' })).toBeVisible();
  await expect(maya.getByRole('grid', { name: 'Task list' })).toBeVisible();

  // Presence: each sees the other online.
  await expect(avery.getByTestId('online-members')).toHaveAttribute('aria-label', /Maya Patel/);
  await expect(maya.getByTestId('online-members')).toHaveAttribute('aria-label', /Avery Chen/);

  // Avery adds a task; it appears for Maya without a reload.
  const planning = avery.getByRole('region', { name: 'Planning' });
  await planning.getByRole('button', { name: 'Add task…' }).click();
  await avery.getByLabel('New task name').fill('Draft launch FAQ');
  await avery.keyboard.press('Enter');
  await avery.keyboard.press('Escape');
  const mayaRow = maya.getByRole('region', { name: 'Planning' }).locator('[data-task-row]').filter({
    has: maya.locator('input[value="Draft launch FAQ"]'),
  });
  await expect(mayaRow).toBeVisible();

  // Maya opens it, assigns it to herself and comments.
  await mayaRow.hover();
  await mayaRow.getByRole('button', { name: /Open details/ }).click();
  const pane = maya.getByTestId('task-pane');
  await pane.getByRole('button', { name: 'Assign task' }).click();
  await maya.getByLabel('Search people').fill('maya');
  await maya.getByRole('option', { name: /Maya Patel/ }).click();
  await pane.getByLabel('Add a comment').fill('I can take this one.');
  await pane.getByRole('button', { name: 'Comment', exact: true }).click();

  // Avery sees the assignee change in the list and Maya's comment in the Inbox.
  const averyRow = avery.locator('[data-task-row]').filter({ has: avery.locator('input[value="Draft launch FAQ"]') });
  await expect(averyRow.getByRole('button', { name: 'Assignee: Maya Patel' })).toBeVisible();
  await avery.getByRole('navigation', { name: 'Sidebar' }).getByRole('link', { name: /Inbox/ }).click();
  const thread = avery.locator('li[data-thread]').filter({ hasText: 'Draft launch FAQ' });
  await expect(thread).toContainText('I can take this one.');
  await expect(thread).toContainText('Maya Patel');

  // Maya completes it; Avery's inbox updates live.
  await pane.getByRole('button', { name: 'Mark complete' }).click();
  await expect(thread).toContainText('marked this task complete');

  await avery.context().close();
  await maya.context().close();
});

test('a teammate joins through an invite link', async ({ browser, page }) => {
  await signIn(page);
  await page.goto('/0/home');
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Invite teammates' }).click();
  const dialog = page.getByRole('dialog', { name: /Invite people/ });
  await dialog.getByLabel("Teammate's email").fill('sam@tasklane.dev');
  await dialog.getByRole('button', { name: 'Create invite link' }).click();
  const url = await dialog.getByLabel('Invite link').inputValue();
  expect(url).toContain('/signup?invite=');

  const context = await browser.newContext();
  const newcomer = await context.newPage();
  await newcomer.goto(url);
  await expect(newcomer.getByRole('heading', { name: 'Join Tasklane Demo' })).toBeVisible();
  await expect(newcomer.getByLabel('Email address')).toHaveValue('sam@tasklane.dev');
  await newcomer.getByLabel('Full name').fill('Sam Rivera');
  await newcomer.getByLabel('Password').fill('a-long-password');
  await newcomer.getByRole('button', { name: 'Create account' }).click();
  await expect(newcomer.getByRole('heading', { name: /Sam/ })).toBeVisible();

  // The original tab learns about the new member live and can assign work to them.
  await page.keyboard.press('Escape');
  await page.goto('/0/project/p_bugs/list');
  const row = page.locator('[data-task-row]').first();
  await row.getByRole('button', { name: /Assign|Assignee/ }).click();
  await page.getByLabel('Search people').fill('sam');
  await expect(page.getByRole('option', { name: /Sam Rivera/ })).toBeVisible();

  // The link only works once.
  const again = await browser.newContext();
  const second = await again.newPage();
  await second.goto(url);
  await expect(second.getByText('This invite link is invalid or has expired.')).toBeVisible();
  await context.close();
  await again.close();
});
