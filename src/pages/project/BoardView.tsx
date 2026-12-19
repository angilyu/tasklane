import { useUi } from '@/store/ui';
import { TaskBoard } from '@/components/views/TaskBoard';
import { ViewToolbar } from '@/components/views/ViewToolbar';
import { usePersistentState } from '@/components/views/columns';
import { DEFAULT_VIEW, type ViewOptions } from '@/lib/viewOptions';
import { useProjectSections } from './useProjectSections';
import type { Project } from '@/types';

export default function BoardView({ project }: { project: Project }) {
  const openQuickAdd = useUi((s) => s.openQuickAdd);
  const [options, setOptions] = usePersistentState<ViewOptions>(`tasklane-view:board:${project.gid}`, {
    ...DEFAULT_VIEW,
    filter: 'all',
  });
  const { sections, onCommit, onAddTask, onAddSection, onRenameSection, onDeleteSection } = useProjectSections(project, options);
  const grouped = options.group === 'sections';
  return (
    <div className="flex h-full flex-col">
      <ViewToolbar
        options={options}
        onChange={setOptions}
        groups={['sections', 'assignee', 'due']}
        onAddTask={() => openQuickAdd({ project: project.gid, section: project.sections[0], assignee: null })}
      />
      <div className="min-h-0 flex-1">
        <TaskBoard
          columns={sections}
          fields={project.custom_field_settings}
          onCommitLayout={grouped && options.sort === 'none' ? onCommit : () => undefined}
          onAddTask={(col, name) => onAddTask(col, name)}
          onAddColumn={grouped ? onAddSection : undefined}
          onRenameColumn={onRenameSection}
          onDeleteColumn={onDeleteSection}
        />
      </div>
    </div>
  );
}
