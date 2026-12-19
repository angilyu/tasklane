import { useCallback, useMemo } from 'react';
import { NavLink, Navigate, useParams } from 'react-router-dom';
import { CalendarDays, KanbanSquare, List } from 'lucide-react';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { Avatar } from '@/components/Avatar';
import { TaskTable, type TableSection } from '@/components/views/TaskTable';
import { TaskBoard } from '@/components/views/TaskBoard';
import { TaskCalendar } from '@/components/views/TaskCalendar';
import { ViewToolbar } from '@/components/views/ViewToolbar';
import { useMyTaskColumns, usePersistentState } from '@/components/views/columns';
import { MY_SECTIONS, myTasksBySection } from '@/lib/selectors';
import { DEFAULT_VIEW, filterTasks, groupTasks, sortTasks, type ViewOptions } from '@/lib/viewOptions';
import { today } from '@/lib/dates';
import type { Layout } from '@/hooks/useContainerDnd';
import type { MyTasksSection } from '@/types';
import { cn } from '@/lib/cn';

const VIEWS = [
  { id: 'list', label: 'List', icon: List },
  { id: 'board', label: 'Board', icon: KanbanSquare },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
] as const;

export default function MyTasksPage() {
  const { view = 'list' } = useParams();
  const me = useStore((s) => s.users[s.me]);
  const tasks = useStore((s) => s.tasks);
  const order = useStore((s) => s.order);
  const projects = useStore((s) => s.projects);
  const users = useStore((s) => s.users);
  const createTask = useStore((s) => s.createTask);
  const applyLayout = useStore((s) => s.applyLayout);
  const openQuickAdd = useUi((s) => s.openQuickAdd);
  const [options, setOptions] = usePersistentState<ViewOptions>('tasklane-view:my-tasks', DEFAULT_VIEW);
  const columns = useMyTaskColumns();

  const bySection = useMemo(() => myTasksBySection({ tasks, order, me: me.gid }), [tasks, order, me.gid]);

  const sections: TableSection[] = useMemo(() => {
    if (options.group === 'sections') {
      return MY_SECTIONS.map((s) => ({
        id: s.id,
        name: s.name,
        tasks: sortTasks(filterTasks(bySection[s.id], options.filter), options.sort),
      }));
    }
    const all = MY_SECTIONS.flatMap((s) => bySection[s.id]);
    return groupTasks(sortTasks(filterTasks(all, options.filter), options.sort), options.group, { projects, users });
  }, [bySection, options, projects, users]);

  const onCommit = useCallback((layout: Layout) => applyLayout(layout, 'my'), [applyLayout]);
  const onAddTask = useCallback(
    (sectionId: string, name: string, after?: string | null) => {
      const isSection = MY_SECTIONS.some((s) => s.id === sectionId);
      return createTask({
        name,
        assignee: me.gid,
        assignee_section: isSection ? (sectionId as MyTasksSection) : 'recent',
        due_on: sectionId === 'due:today' ? today() : null,
        after,
      });
    },
    [createTask, me.gid],
  );

  if (!VIEWS.some((v) => v.id === view)) return <Navigate replace to="/0/my-tasks/list" />;
  const dragDisabled = options.sort !== 'none' || options.group !== 'sections';

  return (
    <div className="flex h-full flex-col">
      <header className="shrink-0 border-b border-line px-6 pt-3">
        <div className="flex items-center gap-3">
          <Avatar user={me} size="lg" />
          <h1 className="text-xl font-medium">My tasks</h1>
        </div>
        <nav aria-label="My tasks views" className="mt-1 flex gap-5 pl-12">
          {VIEWS.map((v) => (
            <NavLink key={v.id} to={`/0/my-tasks/${v.id}`} className={({ isActive }) => cn('tab', isActive && 'tab-active')}>
              <v.icon className="h-4 w-4" />
              {v.label}
            </NavLink>
          ))}
        </nav>
      </header>

      {view !== 'calendar' && (
        <ViewToolbar
          options={options}
          onChange={setOptions}
          groups={['sections', 'due', 'project', 'none']}
          onAddTask={() => openQuickAdd({ assignee: me.gid })}
        />
      )}

      <div className="scroll-thin min-h-0 flex-1 overflow-auto">
        {view === 'list' && (
          <div className="px-6">
            <TaskTable
              sections={sections}
              columns={columns}
              onCommitLayout={onCommit}
              onAddTask={onAddTask}
              dragDisabled={dragDisabled}
            />
          </div>
        )}
        {view === 'board' && (
          <TaskBoard
            columns={sections}
            onCommitLayout={dragDisabled ? () => undefined : onCommit}
            onAddTask={(col, name) => onAddTask(col, name)}
          />
        )}
        {view === 'calendar' && (
          <TaskCalendar
            tasks={filterTasks(Object.values(tasks).filter((t) => t.assignee === me.gid), 'all')}
            onAddTask={(date, name) => createTask({ name, assignee: me.gid, due_on: date })}
          />
        )}
      </div>
    </div>
  );
}
