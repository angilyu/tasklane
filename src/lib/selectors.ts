import type { Db } from '@/shared/db';
import { myOrderKey } from '@/shared/db';
import type { Gid, MyTasksSection, Story, Task } from '@/types';

/** Sort tasks using an ordering hint; unknown ids go last, oldest first. */
export function sortByOrder(tasks: Task[], hint: Gid[] | undefined): Task[] {
  const index = new Map((hint ?? []).map((id, i) => [id, i]));
  return [...tasks].sort((a, b) => {
    const ia = index.get(a.gid);
    const ib = index.get(b.gid);
    if (ia != null && ib != null) return ia - ib;
    if (ia != null) return -1;
    if (ib != null) return 1;
    return a.created_at.localeCompare(b.created_at);
  });
}

export function sectionTasks(db: Pick<Db, 'tasks' | 'order'>, sectionGid: Gid): Task[] {
  const list = Object.values(db.tasks).filter(
    (t) => !t.parent && t.memberships.some((m) => m.section === sectionGid),
  );
  return sortByOrder(list, db.order[sectionGid]);
}

export function projectTasks(db: Pick<Db, 'tasks'>, projectGid: Gid): Task[] {
  return Object.values(db.tasks).filter((t) => !t.parent && t.memberships.some((m) => m.project === projectGid));
}

export function subtasksOf(db: Pick<Db, 'tasks' | 'order'>, taskGid: Gid): Task[] {
  return sortByOrder(
    Object.values(db.tasks).filter((t) => t.parent === taskGid),
    db.order[`sub:${taskGid}`],
  );
}

export const MY_SECTIONS: { id: MyTasksSection; name: string }[] = [
  { id: 'recent', name: 'Recently assigned' },
  { id: 'today', name: 'Do today' },
  { id: 'next_week', name: 'Do next week' },
  { id: 'later', name: 'Do later' },
];

export function myTasks(db: Pick<Db, 'tasks' | 'order' | 'me'>): Task[] {
  return Object.values(db.tasks).filter((t) => t.assignee === db.me);
}

export function myTasksBySection(db: Pick<Db, 'tasks' | 'order' | 'me'>): Record<MyTasksSection, Task[]> {
  const mine = myTasks(db);
  const out = {} as Record<MyTasksSection, Task[]>;
  for (const s of MY_SECTIONS) {
    out[s.id] = sortByOrder(
      mine.filter((t) => t.assignee_section === s.id),
      db.order[myOrderKey(db.me, s.id)],
    );
  }
  return out;
}

export function taskStories(db: Pick<Db, 'stories'>, taskGid: Gid): Story[] {
  return Object.values(db.stories)
    .filter((s) => s.task === taskGid)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export interface InboxThread {
  task: Task;
  stories: Story[];
  latest: string;
  unread: number;
}

/** Activity on tasks the current user follows, grouped per task, newest first. */
export function inboxThreads(
  db: Pick<Db, 'stories' | 'tasks' | 'me' | 'inbox'>,
  mode: 'activity' | 'archive',
): InboxThread[] {
  const archived = new Set(db.inbox.archived);
  const read = new Set(db.inbox.read);
  const byTask = new Map<Gid, Story[]>();
  for (const s of Object.values(db.stories)) {
    const task = db.tasks[s.task];
    if (!task || !task.followers.includes(db.me)) continue;
    if (s.resource_subtype === 'added_to_task' && s.created_by === db.me) continue;
    if (archived.has(s.gid) !== (mode === 'archive')) continue;
    const list = byTask.get(s.task) ?? [];
    list.push(s);
    byTask.set(s.task, list);
  }
  const threads: InboxThread[] = [];
  for (const [taskGid, stories] of byTask) {
    stories.sort((a, b) => a.created_at.localeCompare(b.created_at));
    threads.push({
      task: db.tasks[taskGid],
      stories,
      latest: stories[stories.length - 1].created_at,
      unread: stories.filter((s) => s.created_by !== db.me && !read.has(s.gid)).length,
    });
  }
  return threads.sort((a, b) => b.latest.localeCompare(a.latest));
}

export function unreadCount(db: Pick<Db, 'stories' | 'tasks' | 'me' | 'inbox'>): number {
  return inboxThreads(db, 'activity').reduce((n, t) => n + (t.unread > 0 ? 1 : 0), 0);
}

export function searchAll(db: Pick<Db, 'tasks' | 'projects' | 'users'>, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return { tasks: [], projects: [], users: [] };
  const tasks = Object.values(db.tasks)
    .filter((t) => t.name.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q))
    .sort((a, b) => Number(a.completed) - Number(b.completed) || a.name.localeCompare(b.name));
  const projects = Object.values(db.projects).filter(
    (p) => p.name.toLowerCase().includes(q) || p.notes.toLowerCase().includes(q),
  );
  const users = Object.values(db.users).filter(
    (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
  );
  return { tasks, projects, users };
}

/** Render stored story text from the current user's point of view. */
export function storyText(text: string, meName: string): string {
  return text === `assigned to ${meName}` ? 'assigned to you' : text;
}
