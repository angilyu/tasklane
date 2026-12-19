import { useMemo } from 'react';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { TaskTable, type Column } from '@/components/views/TaskTable';
import { ViewToolbar } from '@/components/views/ViewToolbar';
import { usePersistentState } from '@/components/views/columns';
import { AssigneeField, DueField, EnumField } from '@/components/Fields';
import { DEFAULT_VIEW, type ViewOptions } from '@/lib/viewOptions';
import { useProjectSections } from './useProjectSections';
import type { Project, Task } from '@/types';

export default function ListView({ project }: { project: Project }) {
  const customFields = useStore((s) => s.customFields);
  const openQuickAdd = useUi((s) => s.openQuickAdd);
  const [options, setOptions] = usePersistentState<ViewOptions>(`tasklane-view:list:${project.gid}`, DEFAULT_VIEW);
  const { sections, onCommit, onAddTask, onAddSection, onRenameSection, onDeleteSection } = useProjectSections(project, options);

  const columns = useMemo<Column[]>(
    () => [
      { key: 'assignee', label: 'Assignee', width: 170, render: (t: Task) => <AssigneeField task={t} /> },
      { key: 'due', label: 'Due date', width: 140, render: (t: Task) => <DueField task={t} /> },
      ...project.custom_field_settings
        .filter((f) => customFields[f])
        .map((f) => ({
          key: f,
          label: customFields[f].name,
          width: 130,
          render: (t: Task) => <EnumField task={t} field={f} />,
        })),
    ],
    [project.custom_field_settings, customFields],
  );

  const dragDisabled = options.sort !== 'none' || options.group !== 'sections';
  return (
    <div className="flex h-full flex-col">
      <ViewToolbar
        options={options}
        onChange={setOptions}
        groups={['sections', 'assignee', 'due', 'none']}
        onAddTask={() => openQuickAdd({ project: project.gid, section: project.sections[0], assignee: null })}
      />
      <div className="scroll-thin min-h-0 flex-1 overflow-auto px-6">
        <TaskTable
          sections={sections}
          columns={columns}
          onCommitLayout={onCommit}
          onAddTask={onAddTask}
          onAddSection={options.group === 'sections' ? onAddSection : undefined}
          onRenameSection={onRenameSection}
          onDeleteSection={onDeleteSection}
          dragDisabled={dragDisabled}
        />
      </div>
    </div>
  );
}
