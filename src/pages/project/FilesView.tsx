import { useMemo } from 'react';
import { FileImage, FileSpreadsheet, FileText, Paperclip } from 'lucide-react';
import { useStore } from '@/store';
import { projectTasks } from '@/lib/selectors';
import { useTaskPane } from '@/hooks/useTaskPane';
import type { Project } from '@/types';

const KINDS = [
  { ext: 'pdf', icon: FileText, color: '#e8384f' },
  { ext: 'png', icon: FileImage, color: '#4573d2' },
  { ext: 'xlsx', icon: FileSpreadsheet, color: '#58a182' },
];

/** Files are simulated: each project shows a few placeholder attachments derived from its tasks. */
export default function FilesView({ project }: { project: Project }) {
  const tasks = useStore((s) => s.tasks);
  const { openTask } = useTaskPane();
  const files = useMemo(
    () =>
      projectTasks({ tasks }, project.gid)
        .filter((t) => t.notes || t.likes.length)
        .slice(0, 6)
        .map((t, i) => {
          const kind = KINDS[i % KINDS.length];
          const base = t.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28);
          return { task: t, name: `${base}.${kind.ext}`, ...kind };
        }),
    [tasks, project.gid],
  );
  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto max-w-[1000px] px-6 py-6">
        {files.length ? (
          <div className="grid grid-cols-3 gap-4">
            {files.map((f) => (
              <button
                key={f.name}
                type="button"
                onClick={() => openTask(f.task.gid)}
                className="card overflow-hidden text-left hover:shadow-card-hover"
              >
                <div className="flex h-32 items-center justify-center bg-canvas-subtle">
                  <f.icon className="h-10 w-10" style={{ color: f.color }} />
                </div>
                <div className="p-3">
                  <div className="truncate text-sm font-medium">{f.name}</div>
                  <div className="truncate text-xs text-ink-muted">Attached to {f.task.name}</div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-16 flex flex-col items-center text-center text-ink-muted">
            <Paperclip className="h-10 w-10" />
            <p className="mt-3 text-sm">All attachments to tasks and messages in this project will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
