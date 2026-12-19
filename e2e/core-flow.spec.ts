import { test, expect, type Locator, type Page } from '@playwright/test';
import { addDays, format } from 'date-fns';
import { freshApp } from './helpers';

/** dnd-kit needs real pointer movement in several steps. */
async function drag(page: Page, source: Locator, target: Locator) {
  const from = (await source.boundingBox())!;
  const to = (await target.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 10, from.y + from.height / 2 + 10, { steps: 5 });
  await page.mouse.move(to.x + to.width / 2, to.y + 40, { steps: 15 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  // dnd-kit ignores clicks for 50 ms after a drop.
  await page.waitForTimeout(100);
}

test('core flow: project, list, board, task pane, inbox and search', async ({ page }) => {
  await freshApp(page);

  // Create a project from the Create menu.
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Project' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create a new project' });
  await dialog.getByLabel('Project name').fill('Orbit launch plan');
  await dialog.getByRole('radio', { name: 'List' }).click();
  await dialog.getByRole('button', { name: 'Create project' }).click();
  await expect(page).toHaveURL(/\/0\/project\/[^/]+\/list$/);
  await expect(page.getByLabel('Project name')).toHaveValue('Orbit launch plan');
  await expect(page.getByRole('navigation', { name: 'Sidebar' }).getByRole('link', { name: 'Orbit launch plan' })).toBeVisible();

  // Add tasks inline in the List view. Enter keeps the composer open for the next task.
  const todo = page.getByRole('region', { name: 'To do' });
  await todo.getByRole('button', { name: 'Add task…' }).click();
  await page.getByLabel('New task name').fill('Write the launch spec');
  await page.keyboard.press('Enter');
  await page.getByLabel('New task name').fill('Book the venue');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(todo.locator('[data-task-row]')).toHaveCount(2);
  await expect(todo.locator('input[value="Write the launch spec"]')).toBeVisible();

  // Board: drag the card into the "Doing" column.
  await page.getByRole('link', { name: 'Board', exact: true }).click();
  const card = page.getByRole('article', { name: 'Write the launch spec' });
  const doing = page.locator('section[data-column="Doing"]');
  await expect(card).toBeVisible();
  await drag(page, card, doing);
  await expect(doing.getByRole('article', { name: 'Write the launch spec' })).toBeVisible();
  await expect(page.locator('section[data-column="To do"]').getByRole('article')).toHaveCount(1);

  // Open the task pane from the card.
  await doing.getByText('Write the launch spec').click();
  const pane = page.getByTestId('task-pane');
  await expect(pane).toBeVisible();
  await expect(page).toHaveURL(/\?task=/);
  await expect(pane.getByLabel('Task title')).toHaveValue('Write the launch spec');
  await expect(pane.getByText(/moved this task from "To do" to "Doing"/)).toBeVisible();

  // Assignee.
  await pane.getByRole('button', { name: 'Assign task' }).click();
  await page.getByLabel('Search people').fill('maya');
  await page.getByRole('option', { name: /Maya Patel/ }).click();
  await expect(pane.getByRole('button', { name: 'Assignee: Maya Patel' })).toBeVisible();

  // Due date.
  const due = format(addDays(new Date(), 10), 'yyyy-MM-dd');
  await pane.getByRole('button', { name: 'Set due date' }).click();
  await page.getByTestId('date-picker').getByLabel('Due date').fill(due);
  await page.getByTestId('date-picker').getByRole('button', { name: 'Done' }).click();
  await expect(pane.getByRole('button', { name: `Due date: ${format(addDays(new Date(), 10), 'MMM d')}` })).toBeVisible();

  // Comment.
  await pane.getByLabel('Add a comment').fill('Draft is ready for review.');
  await pane.getByRole('button', { name: 'Comment', exact: true }).click();
  await expect(pane.getByTestId('activity-feed')).toContainText('Draft is ready for review.');

  // Subtask.
  await pane.getByRole('button', { name: 'Add subtask' }).click();
  await page.getByLabel('New subtask name').fill('Collect requirements');
  await page.keyboard.press('Enter');
  await expect(pane.locator('input[aria-label="Subtask name"][value="Collect requirements"]')).toBeVisible();

  // Mark complete (with the celebration).
  await pane.getByRole('button', { name: 'Mark complete' }).click();
  await expect(pane.getByRole('button', { name: 'Completed' })).toBeVisible();
  await expect(page.getByTestId('celebration')).toBeVisible();
  await expect(pane.getByTestId('activity-feed')).toContainText('marked this task complete');
  await expect(pane.getByTestId('activity-feed')).toContainText('assigned to Maya Patel');

  // Escape closes the pane.
  await page.keyboard.press('Escape');
  await expect(pane).toBeHidden();

  // Inbox shows the activity on the followed task.
  await page.getByRole('navigation', { name: 'Sidebar' }).getByRole('link', { name: /Inbox/ }).click();
  const thread = page.locator('li[data-thread]').filter({ hasText: 'Write the launch spec' });
  await expect(thread).toBeVisible();
  await expect(thread).toContainText('marked this task complete');
  await expect(thread).toContainText('Draft is ready for review.');

  // Search: typeahead, then the results page.
  const search = page.getByRole('combobox', { name: 'Search' });
  await search.click();
  await search.fill('launch spec');
  await expect(page.getByRole('listbox', { name: 'Search suggestions' }).getByRole('option', { name: /Write the launch spec/ })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/0\/search\?q=launch(\+|%20)spec/);
  await expect(page.locator('[data-result-task]').filter({ hasText: 'Write the launch spec' })).toBeVisible();

  // Data persists across reloads.
  await page.reload();
  await expect(page.locator('[data-result-task]').filter({ hasText: 'Write the launch spec' })).toBeVisible();
});

test('keyboard: Tab+Q quick add, Enter creates the next row, Cmd/Ctrl+Enter completes', async ({ page }) => {
  await freshApp(page);
  await page.goto('/0/my-tasks/list');
  await expect(page.getByRole('heading', { name: 'My tasks' })).toBeVisible();
  await page.locator('main').click({ position: { x: 600, y: 20 } });

  await page.keyboard.down('Tab');
  await page.keyboard.press('q');
  await page.keyboard.up('Tab');
  const dialog = page.getByRole('dialog', { name: 'New task' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Task name').fill('Quick added task');
  await dialog.getByRole('button', { name: 'Create task' }).click();
  await expect(dialog).toBeHidden();
  const recent = page.getByRole('region', { name: 'Recently assigned' });
  await expect(recent.locator('input[value="Quick added task"]')).toBeVisible();

  // Enter in a task row creates a new row right below it.
  const input = recent.locator('input[value="Quick added task"]');
  await input.click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Follow-up task');
  await page.keyboard.press('Enter');
  await expect(recent.locator('input[value="Follow-up task"]')).toBeVisible();
  await page.keyboard.press('Escape');

  // Select a row and complete it with the keyboard.
  const row = recent.locator('[data-task-row]').filter({ has: page.locator('input[value="Follow-up task"]') });
  await row.hover();
  await row.getByRole('button', { name: /Open details/ }).click();
  await expect(page.getByTestId('task-pane')).toBeVisible();
  await page.getByTestId('task-pane').getByRole('button', { name: 'Mark complete' }).focus();
  await page.keyboard.press('ControlOrMeta+Enter');
  await expect(page.getByTestId('task-pane').getByRole('button', { name: 'Completed' })).toBeVisible();
});

test('list multi-select bulk complete and section management', async ({ page }) => {
  await freshApp(page);
  await page.goto('/0/project/p_bugs/list');
  const rows = page.locator('[data-task-row]');
  await expect(rows.first()).toBeVisible();
  await rows.nth(0).getByLabel('Task name').click({ modifiers: ['ControlOrMeta'] });
  await rows.nth(1).getByLabel('Task name').click({ modifiers: ['ControlOrMeta'] });
  const bar = page.getByRole('toolbar', { name: 'Bulk actions' });
  await expect(bar).toContainText('2 tasks selected');
  await bar.getByRole('button', { name: 'Mark complete' }).click();
  await expect(bar).toBeHidden();
  await expect(page.locator('[data-task-row] [role="checkbox"][aria-checked="true"]')).toHaveCount(2);

  await page.getByRole('button', { name: 'Add section' }).click();
  await page.getByLabel('New section name').fill('Won’t fix');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Won’t fix' })).toBeVisible();
});

test('project views: timeline drag, calendar add, status update, dashboard', async ({ page }) => {
  await freshApp(page);

  // Timeline: drag a bar two days to the right.
  await page.goto('/0/project/p_mobile/timeline');
  const bar = page.getByRole('button', { name: /^Conflict resolution UX, / });
  const before = await bar.getAttribute('aria-label');
  const box = (await bar.boundingBox())!;
  await page.mouse.move(box.x + 30, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 30 + 36 * 2, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(bar).not.toHaveAttribute('aria-label', before!);
  await expect(page.getByTestId('task-pane')).toBeHidden();

  // Calendar: click a day and add a task on it.
  await page.getByRole('link', { name: 'Calendar', exact: true }).click();
  const todayCell = page.locator(`[data-date="${format(new Date(), 'yyyy-MM-dd')}"]`);
  await todayCell.hover();
  await todayCell.getByRole('button', { name: /^Add task on/ }).click();
  await page.getByLabel('New task name').fill('Calendar created task');
  await page.keyboard.press('Enter');
  await expect(todayCell.getByRole('button', { name: 'Calendar created task' })).toBeVisible();

  // Overview: post a status update.
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await page.getByRole('radio', { name: 'At risk' }).click();
  await page.getByLabel('Status title').fill('Sync engine slipping');
  await page.getByRole('button', { name: 'Post update' }).click();
  await expect(page.getByText('Sync engine slipping')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Status: At risk' })).toBeVisible();

  // Dashboard renders charts.
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
  await expect(page.getByRole('figure', { name: 'Incomplete tasks by section' })).toBeVisible();
});

test('global shortcuts, rename and sign out', async ({ page }) => {
  await freshApp(page);
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByRole('combobox', { name: 'Search' })).toBeFocused();
  await page.keyboard.press('Escape');

  await page.goto('/0/project/p_bugs/list');
  await page.getByLabel('Project name').fill('Renamed bugs');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('navigation', { name: 'Sidebar' }).getByRole('link', { name: 'Renamed bugs' })).toBeVisible();

  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto('/0/home');
  await expect(page).toHaveURL(/\/login\?next=/);

  await page.getByLabel('Email address').fill('avery@tasklane.dev');
  await page.getByLabel('Password').fill('tasklane-demo');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: /Avery/ })).toBeVisible();
  // The rename was saved on the server.
  await expect(page.getByRole('navigation', { name: 'Sidebar' }).getByRole('link', { name: 'Renamed bugs' })).toBeVisible();
});
