import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Folder } from 'lucide-react';
import { useStore } from '@/store';
import { Avatar } from '@/components/Avatar';
import { ProjectIcon } from '@/components/ProjectIcon';
import { STATUS_META, COLOR_HEX } from '@/lib/colors';
import { parseDateOnly } from '@/lib/dates';
import { projectTasks } from '@/lib/selectors';

export default function PortfoliosPage() {
  const portfolios = useStore((s) => s.portfolios);
  const projects = useStore((s) => s.projects);
  const users = useStore((s) => s.users);
  const tasks = useStore((s) => s.tasks);

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center border-b border-line px-6">
        <h1 className="text-xl font-medium">Portfolios</h1>
      </header>
      <div className="scroll-thin flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-[1100px] space-y-8">
          {portfolios.map((pf) => (
            <section key={pf.gid} aria-label={pf.name}>
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg text-white" style={{ backgroundColor: COLOR_HEX[pf.color] }}>
                  <Folder className="h-5 w-5" />
                </span>
                <h2 className="text-lg font-medium">{pf.name}</h2>
                <span className="text-sm text-ink-muted">{pf.projects.length} projects</span>
              </div>
              <div className="card overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-ink-muted">
                      <th className="px-4 py-2 font-normal">Name</th>
                      <th className="px-4 py-2 font-normal">Status</th>
                      <th className="px-4 py-2 font-normal">Progress</th>
                      <th className="px-4 py-2 font-normal">Due date</th>
                      <th className="px-4 py-2 font-normal">Owner</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pf.projects
                      .map((g) => projects[g])
                      .filter(Boolean)
                      .map((p) => {
                        const all = projectTasks({ tasks }, p.gid);
                        const done = all.filter((t) => t.completed).length;
                        const pct = all.length ? Math.round((done / all.length) * 100) : 0;
                        const meta = p.current_status ? STATUS_META[p.current_status.color] : null;
                        return (
                          <tr key={p.gid} className="border-b border-line-soft last:border-0 hover:bg-canvas-subtle">
                            <td className="px-4 py-2.5">
                              <Link to={`/0/project/${p.gid}`} className="flex items-center gap-2 hover:underline">
                                <ProjectIcon icon={p.icon} color={p.color} size="sm" /> {p.name}
                              </Link>
                            </td>
                            <td className="px-4 py-2.5">
                              {meta ? (
                                <span className="inline-flex items-center gap-1.5 text-xs">
                                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.dot }} />
                                  {meta.label}
                                </span>
                              ) : (
                                <span className="text-xs text-ink-faint">No status</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-28 rounded-full bg-line-soft">
                                  <div className="h-1.5 rounded-full bg-brand-green" style={{ width: `${pct}%` }} />
                                </div>
                                <span className="text-xs tabular-nums text-ink-muted">{pct}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-xs text-ink-2">{p.due_on ? format(parseDateOnly(p.due_on), 'MMM d') : '—'}</td>
                            <td className="px-4 py-2.5">
                              <span className="flex items-center gap-2 text-xs">
                                <Avatar user={users[p.owner]} size="xs" /> {users[p.owner]?.name}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
