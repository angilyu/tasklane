import { describe, expect, it } from 'vitest';
import { addDays } from 'date-fns';
import { formatDue, isOverdue, toDateOnly } from '@/lib/dates';
import { filterTasks, groupTasks, sortTasks } from '@/lib/viewOptions';
import { searchAll, storyText } from '@/lib/selectors';
import { buildSeed } from '@/data/seed';
import type { Task } from '@/types';

const day = (n: number) => toDateOnly(addDays(new Date(), n));

describe('dates', () => {
  it('formats relative due dates and ranges', () => {
    expect(formatDue(day(0))).toBe('Today');
    expect(formatDue(day(1))).toBe('Tomorrow');
    expect(formatDue(day(-1))).toBe('Yesterday');
    expect(formatDue('2031-05-20', '2031-05-18')).toBe('May 18 – 20, 2031');
    expect(formatDue(null)).toBe('');
  });

  it('detects overdue tasks', () => {
    expect(isOverdue(day(-2))).toBe(true);
    expect(isOverdue(day(-2), true)).toBe(false);
    expect(isOverdue(day(0))).toBe(false);
  });
});

describe('view options', () => {
  const db = buildSeed();
  const tasks = Object.values(db.tasks).filter((t) => !t.parent);

  it('filters by completion', () => {
    expect(filterTasks(tasks, 'completed').every((t) => t.completed)).toBe(true);
    expect(filterTasks(tasks, 'incomplete').every((t) => !t.completed)).toBe(true);
  });

  it('sorts by due date with undated tasks last', () => {
    const undated = { ...tasks[0], gid: 'undated', due_on: null };
    const sorted = sortTasks([undated, ...tasks], 'due');
    const dated = sorted.filter((t) => t.due_on).map((t) => t.due_on!);
    expect(dated).toEqual([...dated].sort());
    expect(sorted.at(-1)?.due_on ?? null).toBeNull();
  });

  it('groups by due date buckets', () => {
    const groups = groupTasks(tasks, 'due', db);
    expect(groups.map((g) => g.name)).toContain('Overdue');
    const total = groups.reduce((n, g) => n + g.tasks.length, 0);
    expect(total).toBe(tasks.length);
  });

  it('groups by assignee', () => {
    const groups = groupTasks(tasks as Task[], 'assignee', db);
    expect(groups.find((g) => g.name === 'Unassigned')?.tasks.every((t) => !t.assignee)).toBe(true);
  });
});

describe('search', () => {
  it('finds tasks, projects and people case-insensitively', () => {
    const db = buildSeed();
    expect(searchAll(db, 'SITEMAP').tasks.map((t) => t.name)).toContain('Finalize sitemap and navigation');
    expect(searchAll(db, 'bug').projects.map((p) => p.name)).toContain('Bug triage');
    expect(searchAll(db, 'maya').users.map((u) => u.name)).toEqual(['Maya Patel']);
    expect(searchAll(db, '   ').tasks).toEqual([]);
  });

  it('renders assignment stories from the viewer perspective', () => {
    expect(storyText('assigned to Avery Chen', 'Avery Chen')).toBe('assigned to you');
    expect(storyText('assigned to Maya Patel', 'Avery Chen')).toBe('assigned to Maya Patel');
  });
});
