import { daysFromToday } from '@/lib/dates';
import type { Gid, Project, Task, User } from '@/types';

export type CompletionFilter = 'incomplete' | 'completed' | 'all';
export type SortKey = 'none' | 'due' | 'alpha' | 'created';
export type GroupKey = 'sections' | 'due' | 'project' | 'assignee' | 'none';

export interface ViewOptions {
  filter: CompletionFilter;
  sort: SortKey;
  group: GroupKey;
}

const RECENT_MS = 60_000;

export const DEFAULT_VIEW: ViewOptions = { filter: 'incomplete', sort: 'none', group: 'sections' };

export function filterTasks(tasks: Task[], filter: CompletionFilter): Task[] {
  if (filter === 'all') return tasks;
  if (filter === 'completed') return tasks.filter((t) => t.completed);
  // Like most task apps, keep just-completed tasks visible for a moment so the row does not jump away.
  const now = Date.now();
  return tasks.filter((t) => !t.completed || (t.completed_at != null && now - Date.parse(t.completed_at) < RECENT_MS));
}

export function sortTasks(tasks: Task[], sort: SortKey): Task[] {
  if (sort === 'none') return tasks;
  const copy = [...tasks];
  if (sort === 'alpha') copy.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'due') copy.sort((a, b) => (a.due_on ?? '9999-12-31').localeCompare(b.due_on ?? '9999-12-31'));
  if (sort === 'created') copy.sort((a, b) => b.created_at.localeCompare(a.created_at));
  return copy;
}

export interface Group {
  id: string;
  name: string;
  tasks: Task[];
}

const DUE_BUCKETS: { id: string; name: string; test: (d: number | null) => boolean }[] = [
  { id: 'due:overdue', name: 'Overdue', test: (d) => d != null && d < 0 },
  { id: 'due:today', name: 'Today', test: (d) => d === 0 },
  { id: 'due:week', name: 'Next 7 days', test: (d) => d != null && d > 0 && d <= 7 },
  { id: 'due:later', name: 'Later', test: (d) => d != null && d > 7 },
  { id: 'due:none', name: 'No due date', test: (d) => d == null },
];

export function groupTasks(
  tasks: Task[],
  key: Exclude<GroupKey, 'sections'>,
  ctx: { projects: Record<Gid, Project>; users: Record<Gid, User> },
): Group[] {
  if (key === 'none') return [{ id: 'all', name: 'All tasks', tasks }];
  if (key === 'due') {
    return DUE_BUCKETS.map((b) => ({
      id: b.id,
      name: b.name,
      tasks: tasks.filter((t) => b.test(t.due_on ? daysFromToday(t.due_on) : null)),
    })).filter((g) => g.tasks.length > 0);
  }
  const map = new Map<string, Group>();
  for (const t of tasks) {
    let id: string;
    let name: string;
    if (key === 'project') {
      const p = t.memberships[0] ? ctx.projects[t.memberships[0].project] : null;
      id = `project:${p?.gid ?? 'none'}`;
      name = p?.name ?? 'No project';
    } else {
      const u = t.assignee ? ctx.users[t.assignee] : null;
      id = `assignee:${u?.gid ?? 'none'}`;
      name = u?.name ?? 'Unassigned';
    }
    const g = map.get(id) ?? { id, name, tasks: [] };
    g.tasks.push(t);
    map.set(id, g);
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}
