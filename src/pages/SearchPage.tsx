import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useStore } from '@/store';
import { Avatar } from '@/components/Avatar';
import { ColorChip, ProjectIcon } from '@/components/ProjectIcon';
import { TaskCheck } from '@/components/TaskCheck';
import { dueClass } from '@/lib/taskStyle';
import { useTaskPane } from '@/hooks/useTaskPane';
import { searchAll } from '@/lib/selectors';
import { formatDue } from '@/lib/dates';
import { cn } from '@/lib/cn';

type Tab = 'all' | 'tasks' | 'projects' | 'people';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const tab = (params.get('tab') as Tab) ?? 'all';
  const tasks = useStore((s) => s.tasks);
  const projects = useStore((s) => s.projects);
  const users = useStore((s) => s.users);
  const { openTask } = useTaskPane();
  const results = useMemo(() => searchAll({ tasks, projects, users }, q), [tasks, projects, users, q]);

  const setTab = (t: Tab) => {
    const next = new URLSearchParams(params);
    next.set('tab', t);
    setParams(next);
  };

  const counts = { all: results.tasks.length + results.projects.length + results.users.length, tasks: results.tasks.length, projects: results.projects.length, people: results.users.length };

  return (
    <div className="flex h-full flex-col">
      <header className="shrink-0 border-b border-line px-6 pt-3">
        <h1 className="text-xl font-medium">
          Search results{q && <span className="text-ink-muted"> for “{q}”</span>}
        </h1>
        <div role="tablist" aria-label="Result types" className="mt-1 flex gap-5">
          {(['all', 'tasks', 'projects', 'people'] as Tab[]).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn('tab capitalize', tab === t && 'tab-active')}>
              {t} <span className="text-xs text-ink-faint">{counts[t]}</span>
            </button>
          ))}
        </div>
      </header>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-6 py-4">
        {!q.trim() && (
          <div className="mt-20 flex flex-col items-center text-ink-muted">
            <Search className="h-10 w-10" />
            <p className="mt-3 text-sm">Type in the search box above to find tasks, projects and people.</p>
          </div>
        )}
        {q.trim() && counts.all === 0 && <p className="mt-10 text-center text-sm text-ink-muted">No results found for “{q}”.</p>}

        {(tab === 'all' || tab === 'tasks') && results.tasks.length > 0 && (
          <section aria-label="Tasks" className="mb-6">
            <h2 className="mb-1 text-xs font-medium uppercase tracking-wide text-ink-muted">Tasks</h2>
            <ul className="border-t border-line">
              {(tab === 'all' ? results.tasks.slice(0, 8) : results.tasks).map((t) => {
                const p = t.memberships[0] ? projects[t.memberships[0].project] : null;
                return (
                  <li
                    key={t.gid}
                    data-result-task={t.gid}
                    onClick={(e) => !(e.target as HTMLElement).closest('button') && openTask(t.gid)}
                    className="flex h-10 cursor-pointer items-center gap-3 border-b border-line-soft px-2 hover:bg-canvas-subtle"
                  >
                    <TaskCheck task={t} />
                    <span className={cn('min-w-0 flex-1 truncate text-sm', t.completed && 'text-ink-muted line-through')}>{t.name}</span>
                    {p && (
                      <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                        <ColorChip color={p.color} /> {p.name}
                      </span>
                    )}
                    <span className={cn('w-20 text-right text-xs', dueClass(t))}>{formatDue(t.due_on)}</span>
                    <Avatar user={t.assignee ? users[t.assignee] : null} size="sm" />
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {(tab === 'all' || tab === 'projects') && results.projects.length > 0 && (
          <section aria-label="Projects" className="mb-6">
            <h2 className="mb-1 text-xs font-medium uppercase tracking-wide text-ink-muted">Projects</h2>
            <ul className="grid grid-cols-2 gap-2 xl:grid-cols-3">
              {results.projects.map((p) => (
                <li key={p.gid}>
                  <Link to={`/0/project/${p.gid}`} className="flex items-center gap-3 rounded-lg border border-line p-3 hover:shadow-card">
                    <ProjectIcon icon={p.icon} color={p.color} size="md" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{p.name}</span>
                      <span className="block truncate text-xs text-ink-muted">{p.notes}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {(tab === 'all' || tab === 'people') && results.users.length > 0 && (
          <section aria-label="People">
            <h2 className="mb-1 text-xs font-medium uppercase tracking-wide text-ink-muted">People</h2>
            <ul className="grid grid-cols-2 gap-2 xl:grid-cols-3">
              {results.users.map((u) => {
                const open = Object.values(tasks).filter((t) => t.assignee === u.gid && !t.completed).length;
                return (
                  <li key={u.gid} className="flex items-center gap-3 rounded-lg border border-line p-3">
                    <Avatar user={u} size="lg" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{u.name}</span>
                      <span className="block truncate text-xs text-ink-muted">
                        {u.title} · {open} open tasks
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
