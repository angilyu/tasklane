import { useMemo } from 'react';
import { useStore } from '@/store';
import { BarChart, Donut, HBarChart, StatTile } from '@/components/charts/Charts';
import { isOverdue } from '@/lib/dates';
import { projectTasks } from '@/lib/selectors';
import type { Project } from '@/types';

export default function DashboardView({ project }: { project: Project }) {
  const tasks = useStore((s) => s.tasks);
  const sections = useStore((s) => s.sections);
  const users = useStore((s) => s.users);
  const customFields = useStore((s) => s.customFields);

  const data = useMemo(() => {
    const all = projectTasks({ tasks }, project.gid);
    const completed = all.filter((t) => t.completed).length;
    const overdue = all.filter((t) => isOverdue(t.due_on, t.completed)).length;
    const bySection = project.sections.map((s) => ({
      label: sections[s]?.name ?? '',
      value: all.filter((t) => !t.completed && t.memberships.some((m) => m.section === s)).length,
      color: project.color,
    }));
    const assigneeCounts = new Map<string, number>();
    for (const t of all) {
      if (t.completed) continue;
      const k = t.assignee ?? 'none';
      assigneeCounts.set(k, (assigneeCounts.get(k) ?? 0) + 1);
    }
    const byAssignee = [...assigneeCounts.entries()]
      .map(([k, v]) => ({ label: k === 'none' ? 'Unassigned' : (users[k]?.name ?? 'Unknown'), value: v, color: k === 'none' ? ('slate' as const) : users[k]?.color }))
      .sort((a, b) => b.value - a.value);
    const priority = customFields.cf_priority;
    const byPriority = priority
      ? priority.enum_options.map((o) => ({
          label: o.name,
          value: all.filter((t) => !t.completed && t.custom_fields.cf_priority === o.gid).length,
          color: o.color,
        }))
      : [];
    return { all, completed, overdue, bySection, byAssignee, byPriority };
  }, [tasks, sections, users, customFields, project]);

  return (
    <div className="scroll-thin h-full overflow-y-auto bg-canvas-subtle">
      <div className="mx-auto max-w-[1200px] space-y-5 px-8 py-6">
        <div className="grid grid-cols-4 gap-4">
          <StatTile label="Completed tasks" value={data.completed} tone="green" />
          <StatTile label="Incomplete tasks" value={data.all.length - data.completed} />
          <StatTile label="Overdue tasks" value={data.overdue} tone={data.overdue ? 'red' : undefined} />
          <StatTile label="Total tasks" value={data.all.length} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="card p-5">
            <h3 className="mb-4 text-sm font-medium">Incomplete tasks by section</h3>
            <BarChart data={data.bySection} label="Incomplete tasks by section" />
          </div>
          <div className="card p-5">
            <h3 className="mb-4 text-sm font-medium">Total tasks by completion status</h3>
            <Donut
              label="Tasks by completion status"
              data={[
                { label: 'Completed', value: data.completed, color: 'green' },
                { label: 'Incomplete', value: data.all.length - data.completed, color: 'indigo' },
              ]}
            />
          </div>
          <div className="card p-5">
            <h3 className="mb-4 text-sm font-medium">Upcoming tasks by assignee</h3>
            <HBarChart data={data.byAssignee} label="Incomplete tasks by assignee" />
          </div>
          <div className="card p-5">
            <h3 className="mb-4 text-sm font-medium">Incomplete tasks by priority</h3>
            <Donut label="Incomplete tasks by priority" data={data.byPriority} />
          </div>
        </div>
      </div>
    </div>
  );
}
