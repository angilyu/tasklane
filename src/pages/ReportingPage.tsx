import { useMemo } from 'react';
import { useStore } from '@/store';
import { BarChart, Donut, HBarChart, StatTile } from '@/components/charts/Charts';
import { isOverdue } from '@/lib/dates';
import { projectTasks } from '@/lib/selectors';

export default function ReportingPage() {
  const tasks = useStore((s) => s.tasks);
  const projects = useStore((s) => s.projects);
  const users = useStore((s) => s.users);

  const data = useMemo(() => {
    const all = Object.values(tasks).filter((t) => !t.parent);
    const completed = all.filter((t) => t.completed).length;
    const overdue = all.filter((t) => isOverdue(t.due_on, t.completed)).length;
    const byProject = Object.values(projects).map((p) => ({
      label: p.name,
      value: projectTasks({ tasks }, p.gid).filter((t) => !t.completed).length,
      color: p.color,
    }));
    const byUser = Object.values(users)
      .map((u) => ({ label: u.name, value: all.filter((t) => t.assignee === u.gid && !t.completed).length, color: u.color }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value);
    return { all, completed, overdue, byProject, byUser };
  }, [tasks, projects, users]);

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center border-b border-line px-6">
        <h1 className="text-xl font-medium">Reporting</h1>
        <span className="ml-3 text-sm text-ink-muted">Workspace dashboard</span>
      </header>
      <div className="scroll-thin flex-1 overflow-y-auto bg-canvas-subtle">
        <div className="mx-auto max-w-[1200px] space-y-5 px-8 py-6">
          <div className="grid grid-cols-4 gap-4">
            <StatTile label="Total tasks" value={data.all.length} />
            <StatTile label="Completed" value={data.completed} tone="green" />
            <StatTile label="Incomplete" value={data.all.length - data.completed} />
            <StatTile label="Overdue" value={data.overdue} tone="red" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="card p-5">
              <h2 className="mb-4 text-sm font-medium">Incomplete tasks by project</h2>
              <BarChart data={data.byProject} label="Incomplete tasks by project" />
            </div>
            <div className="card p-5">
              <h2 className="mb-4 text-sm font-medium">Completion across the workspace</h2>
              <Donut
                label="Completion across the workspace"
                data={[
                  { label: 'Completed', value: data.completed, color: 'green' },
                  { label: 'Incomplete', value: data.all.length - data.completed - data.overdue, color: 'blue' },
                  { label: 'Overdue', value: data.overdue, color: 'coral' },
                ]}
              />
            </div>
            <div className="card col-span-2 p-5">
              <h2 className="mb-4 text-sm font-medium">Workload: incomplete tasks by assignee</h2>
              <HBarChart data={data.byUser} label="Incomplete tasks by assignee" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
