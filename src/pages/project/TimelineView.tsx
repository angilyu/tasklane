import { Timeline } from '@/components/views/Timeline';
import { useProjectSections } from './useProjectSections';
import type { Project } from '@/types';

export default function TimelineView({ project }: { project: Project }) {
  const { sections } = useProjectSections(project);
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-11 shrink-0 items-center gap-3 border-b border-line px-6 text-xs text-ink-muted">
        <span>Drag a bar to reschedule, drag its right edge to change the due date.</span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-0.5 bg-coral-500" /> Today
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Timeline groups={sections} color={project.color} />
      </div>
    </div>
  );
}
