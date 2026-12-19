import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { format, subDays } from 'date-fns';
import { CheckCircle2, Lock, Plus, UserPlus, Users } from 'lucide-react';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { Avatar } from '@/components/Avatar';
import { ProjectIcon, ColorChip } from '@/components/ProjectIcon';
import { TaskCheck } from '@/components/TaskCheck';
import { dueClass } from '@/lib/taskStyle';
import { useTaskPane } from '@/hooks/useTaskPane';
import { formatDue, greeting, isOverdue, today } from '@/lib/dates';
import { projectTasks } from '@/lib/selectors';
import { cn } from '@/lib/cn';
import type { Task } from '@/types';

type Tab = 'upcoming' | 'overdue' | 'completed';

export default function HomePage() {
  const me = useStore((s) => s.users[s.me]);
  const tasks = useStore((s) => s.tasks);
  const weekAgo = useMemo(() => subDays(new Date(), 7).toISOString(), []);
  const mine = useMemo(() => Object.values(tasks).filter((t) => t.assignee === me.gid), [tasks, me.gid]);
  const completedThisWeek = mine.filter((t) => t.completed && t.completed_at && t.completed_at >= weekAgo).length;
  const collaborators = useMemo(() => {
    const set = new Set<string>();
    for (const t of mine) for (const f of t.followers) if (f !== me.gid) set.add(f);
    return set.size;
  }, [mine, me.gid]);

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center border-b border-line px-6">
        <h1 className="text-xl font-medium">Home</h1>
      </header>
      <div className="scroll-thin flex-1 overflow-y-auto bg-gradient-to-b from-[#fbf7f6] to-white">
        <div className="mx-auto max-w-[1080px] px-8 pb-16 pt-8">
          <div className="text-center">
            <p className="text-sm font-medium text-ink-2">{format(new Date(), 'EEEE, MMMM d')}</p>
            <h2 className="mt-1 text-[32px] font-normal leading-tight tracking-tight">
              {greeting()}, {me.name.split(' ')[0]}
            </h2>
            <div className="mt-4 inline-flex items-center gap-4 rounded-full bg-white px-5 py-2 text-sm text-ink-2 shadow-card">
              <span className="font-medium">My week</span>
              <span className="h-4 w-px bg-line" />
              <span className="flex items-center gap-1.5" data-testid="week-completed">
                <CheckCircle2 className="h-4 w-4 text-ink-muted" />
                <strong className="font-semibold">{completedThisWeek}</strong> tasks completed
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-ink-muted" />
                <strong className="font-semibold">{collaborators}</strong> collaborators
              </span>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 xl:grid-cols-2">
            <MyTasksWidget tasks={mine} />
            <ProjectsWidget />
            <PeopleWidget />
            <GoalsWidget />
          </div>
        </div>
      </div>
    </div>
  );
}

function Widget({ title, action, children, className }: { title: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('card flex min-h-[340px] flex-col px-6 pb-4 pt-5', className)}>
      <div className="mb-3 flex items-center gap-3">
        {typeof title === 'string' ? <h3 className="text-lg font-medium">{title}</h3> : title}
        <span className="flex-1" />
        {action}
      </div>
      {children}
    </section>
  );
}

function MyTasksWidget({ tasks }: { tasks: Task[] }) {
  const me = useStore((s) => s.users[s.me]);
  const projects = useStore((s) => s.projects);
  const createTask = useStore((s) => s.createTask);
  const { openTask } = useTaskPane();
  const [tab, setTab] = useState<Tab>('upcoming');
  const [adding, setAdding] = useState(false);
  const t0 = today();

  const lists = useMemo(() => {
    const open = tasks.filter((t) => !t.completed);
    const byDue = (a: Task, b: Task) => (a.due_on ?? '9999').localeCompare(b.due_on ?? '9999');
    return {
      upcoming: open.filter((t) => !t.due_on || t.due_on >= t0).sort(byDue),
      overdue: open.filter((t) => isOverdue(t.due_on)).sort(byDue),
      completed: tasks
        .filter((t) => t.completed)
        .sort((a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? '')),
    };
  }, [tasks, t0]);
  const list = lists[tab];

  return (
    <Widget
      title={
        <div className="flex items-center gap-3">
          <Avatar user={me} size="lg" />
          <Link to="/0/my-tasks/list" className="flex items-center gap-1.5 text-lg font-medium hover:underline">
            My tasks <Lock className="h-3.5 w-3.5 text-ink-muted" aria-label="Private" />
          </Link>
        </div>
      }
    >
      <div role="tablist" aria-label="My tasks filter" className="flex gap-5 border-b border-line">
        {(['upcoming', 'overdue', 'completed'] as Tab[]).map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn('tab h-9 capitalize', tab === t && 'tab-active')}
          >
            {t}
            {t === 'overdue' && lists.overdue.length > 0 && <span className="text-red-600">({lists.overdue.length})</span>}
          </button>
        ))}
      </div>
      <div className="scroll-thin -mx-2 mt-1 max-h-[300px] flex-1 overflow-y-auto" role="tabpanel">
        {adding ? (
          <div className="flex h-10 items-center gap-2 border-b border-line-soft px-2">
            <span className="h-[18px] w-[18px] rounded-full border border-ink-faint" />
            <input
              autoFocus
              aria-label="New task name"
              placeholder="Write a task name"
              className="flex-1 text-sm focus:outline-none"
              onKeyDown={(e) => {
                const el = e.target as HTMLInputElement;
                if (e.key === 'Enter' && el.value.trim()) {
                  createTask({ name: el.value.trim(), assignee: me.gid });
                  el.value = '';
                }
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  setAdding(false);
                }
              }}
              onBlur={(e) => {
                if (e.target.value.trim()) createTask({ name: e.target.value.trim(), assignee: me.gid });
                setAdding(false);
              }}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex h-10 w-full items-center gap-2 px-2 text-sm text-ink-muted hover:text-ink"
          >
            <Plus className="h-4 w-4" /> Create task
          </button>
        )}
        {list.slice(0, 12).map((t) => {
          const p = t.memberships[0] ? projects[t.memberships[0].project] : null;
          return (
            <div
              key={t.gid}
              className="group flex h-10 cursor-pointer items-center gap-2 border-b border-line-soft px-2 hover:bg-canvas-subtle"
              onClick={(e) => !(e.target as HTMLElement).closest('button') && openTask(t.gid)}
            >
              <TaskCheck task={t} />
              <span className={cn('min-w-0 flex-1 truncate text-sm', t.completed && 'text-ink-muted')}>{t.name}</span>
              {p && (
                <span className="hidden max-w-[140px] items-center gap-1.5 truncate rounded-full bg-canvas-subtle px-2 py-0.5 text-xs text-ink-2 sm:flex">
                  <ColorChip color={p.color} />
                  <span className="truncate">{p.name}</span>
                </span>
              )}
              <span className={cn('w-20 shrink-0 text-right text-xs', dueClass(t))}>{formatDue(t.due_on)}</span>
            </div>
          );
        })}
        {list.length === 0 && (
          <p className="px-2 py-8 text-center text-sm text-ink-muted">
            {tab === 'overdue' ? 'Nothing overdue. Nice!' : tab === 'completed' ? 'No completed tasks yet.' : 'You are all caught up.'}
          </p>
        )}
      </div>
    </Widget>
  );
}

function ProjectsWidget() {
  const projects = useStore((s) => s.projects);
  const recent = useStore((s) => s.recentProjects);
  const tasks = useStore((s) => s.tasks);
  const open = useUi((s) => s.setCreateProjectOpen);
  const list = recent.map((g) => projects[g]).filter(Boolean).slice(0, 6);
  return (
    <Widget title="Projects" action={<span className="text-xs text-ink-muted">Recents</span>}>
      <div className="grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => open(true)}
          className="flex items-center gap-3 rounded-lg p-2 text-left hover:bg-canvas-subtle"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-dashed border-ink-faint text-ink-muted">
            <Plus className="h-5 w-5" />
          </span>
          <span className="text-sm text-ink-muted">Create project</span>
        </button>
        {list.map((p) => {
          const soon = projectTasks({ tasks }, p.gid).filter(
            (t) => !t.completed && t.due_on && t.due_on <= format(new Date(Date.now() + 7 * 864e5), 'yyyy-MM-dd'),
          ).length;
          return (
            <Link key={p.gid} to={`/0/project/${p.gid}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-canvas-subtle">
              <ProjectIcon icon={p.icon} color={p.color} size="lg" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{p.name}</span>
                <span className="block text-xs text-ink-muted">
                  {soon > 0 ? `${soon} task${soon > 1 ? 's' : ''} due soon` : 'Nothing due soon'}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </Widget>
  );
}

function PeopleWidget() {
  const users = useStore((s) => s.users);
  const me = useStore((s) => s.me);
  const tasks = useStore((s) => s.tasks);
  const invite = useUi((s) => s.setInviteOpen);
  const people = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of Object.values(tasks)) {
      if (!t.followers.includes(me)) continue;
      for (const f of t.followers) if (f !== me) counts.set(f, (counts.get(f) ?? 0) + 1);
    }
    return Object.values(users)
      .filter((u) => u.gid !== me)
      .sort((a, b) => (counts.get(b.gid) ?? 0) - (counts.get(a.gid) ?? 0))
      .slice(0, 7);
  }, [tasks, users, me]);
  return (
    <Widget title="People" action={<span className="text-xs text-ink-muted">Frequent collaborators</span>}>
      <div className="grid grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => invite(true)}
          className="flex flex-col items-center gap-2 rounded-lg p-3 text-center hover:bg-canvas-subtle"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-ink-faint text-ink-muted">
            <UserPlus className="h-5 w-5" />
          </span>
          <span className="text-xs text-ink-muted">Invite</span>
        </button>
        {people.map((u) => (
          <Link
            key={u.gid}
            to={`/0/search?q=${encodeURIComponent(u.name)}&tab=people`}
            className="flex flex-col items-center gap-2 rounded-lg p-3 text-center hover:bg-canvas-subtle"
          >
            <Avatar user={u} size="xl" />
            <span className="w-full truncate text-xs font-medium">{u.name}</span>
          </Link>
        ))}
      </div>
    </Widget>
  );
}

function GoalsWidget() {
  const goals = useStore((s) => s.goals);
  return (
    <Widget title="Goals" action={<Link to="/0/goals" className="text-xs text-ink-muted hover:text-ink">View all</Link>}>
      {goals.length === 0 && (
        <p className="py-8 text-center text-sm text-ink-muted">
          No goals yet.{' '}
          <Link to="/0/goals" className="text-brand-blue hover:underline">
            Set your team's first goal
          </Link>
        </p>
      )}
      <ul className="space-y-3">
        {goals.slice(0, 4).map((g) => (
          <li key={g.gid}>
            <div className="flex items-center justify-between text-sm">
              <span className="truncate">{g.name}</span>
              <span className="ml-3 text-xs tabular-nums text-ink-muted">{g.progress}%</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-line-soft">
              <div
                className={cn(
                  'h-1.5 rounded-full',
                  g.status === 'green' ? 'bg-brand-green' : g.status === 'yellow' ? 'bg-[#f1bd6c]' : g.status === 'red' ? 'bg-red-500' : 'bg-brand-blue',
                )}
                style={{ width: `${g.progress}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Widget>
  );
}
