import { useCallback, useMemo } from 'react';
import { useStore } from '@/store';
import { sectionTasks } from '@/lib/selectors';
import { filterTasks, groupTasks, sortTasks, type ViewOptions } from '@/lib/viewOptions';
import type { Layout } from '@/hooks/useContainerDnd';
import type { Gid, Project, Task } from '@/types';

export interface ProjectSection {
  id: Gid;
  name: string;
  tasks: Task[];
  editable: boolean;
}

/** Sections of a project with their (filtered/sorted/grouped) tasks and the common mutations. */
export function useProjectSections(project: Project, options?: ViewOptions) {
  const tasks = useStore((s) => s.tasks);
  const order = useStore((s) => s.order);
  const sections = useStore((s) => s.sections);
  const users = useStore((s) => s.users);
  const projects = useStore((s) => s.projects);
  const createTask = useStore((s) => s.createTask);
  const applyLayout = useStore((s) => s.applyLayout);
  const addSection = useStore((s) => s.addSection);
  const renameSection = useStore((s) => s.renameSection);
  const deleteSection = useStore((s) => s.deleteSection);

  const list = useMemo<ProjectSection[]>(() => {
    const raw = project.sections
      .filter((id) => sections[id])
      .map((id) => ({ id, name: sections[id].name, tasks: sectionTasks({ tasks, order }, id), editable: true }));
    if (!options) return raw;
    if (options.group === 'sections') {
      return raw.map((s) => ({ ...s, tasks: sortTasks(filterTasks(s.tasks, options.filter), options.sort) }));
    }
    const all = raw.flatMap((s) => s.tasks);
    return groupTasks(sortTasks(filterTasks(all, options.filter), options.sort), options.group, { projects, users }).map(
      (g) => ({ ...g, editable: false }),
    );
  }, [project.sections, sections, tasks, order, options, projects, users]);

  const onCommit = useCallback((layout: Layout) => applyLayout(layout, 'project'), [applyLayout]);

  const onAddTask = useCallback(
    (sectionId: string, name: string, after?: Gid | null) => {
      const isSection = project.sections.includes(sectionId);
      const assignee = sectionId.startsWith('assignee:') ? sectionId.slice(9) : null;
      return createTask({
        name,
        project: project.gid,
        section: isSection ? sectionId : project.sections[0],
        assignee: assignee && assignee !== 'none' ? assignee : null,
        after,
      });
    },
    [createTask, project.gid, project.sections],
  );

  return {
    sections: list,
    onCommit,
    onAddTask,
    onAddSection: (name: string) => addSection(project.gid, name),
    onRenameSection: renameSection,
    onDeleteSection: deleteSection,
  };
}
