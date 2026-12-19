import { useMemo } from 'react';
import { useStore } from '@/store';
import { TaskCalendar } from '@/components/views/TaskCalendar';
import { projectTasks } from '@/lib/selectors';
import type { Project } from '@/types';

export default function CalendarView({ project }: { project: Project }) {
  const tasks = useStore((s) => s.tasks);
  const createTask = useStore((s) => s.createTask);
  const list = useMemo(() => projectTasks({ tasks }, project.gid), [tasks, project.gid]);
  return (
    <TaskCalendar
      tasks={list}
      onAddTask={(date, name) => createTask({ name, project: project.gid, section: project.sections[0], due_on: date })}
    />
  );
}
