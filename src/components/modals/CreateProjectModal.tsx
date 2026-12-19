import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Check, GanttChartSquare, KanbanSquare, List, Plus } from 'lucide-react';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { Modal } from '@/components/Modal';
import { ProjectIcon } from '@/components/ProjectIcon';
import { PROJECT_TEMPLATES } from '@/lib/templates';
import { COLOR_HEX } from '@/lib/colors';
import { cn } from '@/lib/cn';
import type { ColorName, ProjectView } from '@/types';

const VIEWS: { id: ProjectView; label: string; icon: React.ReactNode }[] = [
  { id: 'list', label: 'List', icon: <List className="h-5 w-5" /> },
  { id: 'board', label: 'Board', icon: <KanbanSquare className="h-5 w-5" /> },
  { id: 'timeline', label: 'Timeline', icon: <GanttChartSquare className="h-5 w-5" /> },
  { id: 'calendar', label: 'Calendar', icon: <CalendarDays className="h-5 w-5" /> },
];

const SWATCHES: ColorName[] = ['coral', 'orange', 'amber', 'green', 'teal', 'blue', 'indigo', 'purple', 'pink', 'slate'];

export function CreateProjectModal() {
  const open = useUi((s) => s.createProjectOpen);
  const setOpen = useUi((s) => s.setCreateProjectOpen);
  const teams = useStore((s) => s.teams);
  const createProject = useStore((s) => s.createProject);
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [template, setTemplate] = useState<string | null>(null);
  const [view, setView] = useState<ProjectView>('list');
  const [team, setTeam] = useState('');
  const [color, setColor] = useState<ColorName>('coral');

  useEffect(() => {
    if (!open) return;
    setName('');
    setTemplate(null);
    setView('list');
    setTeam(Object.keys(teams)[0] ?? '');
    setColor('coral');
  }, [open, teams]);

  const submit = () => {
    if (!name.trim()) return;
    const tpl = PROJECT_TEMPLATES.find((t) => t.id === template);
    const gid = createProject({
      name,
      template,
      default_view: view,
      team,
      color,
      icon: tpl?.icon ?? (view === 'board' ? 'board' : view === 'calendar' ? 'calendar' : 'list'),
    });
    setOpen(false);
    navigate(`/0/project/${gid}/${view}`);
  };

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Create a new project"
      width="max-w-2xl"
      footer={
        <>
          <button type="button" className="btn" onClick={() => setOpen(false)}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" disabled={!name.trim()} onClick={submit}>
            Create project
          </button>
        </>
      }
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-muted">Project name</span>
          <input
            data-autofocus
            className="input"
            aria-label="Project name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Spring campaign"
          />
        </label>

        <fieldset>
          <legend className="mb-1.5 text-xs font-medium text-ink-muted">Start with</legend>
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              aria-pressed={template === null}
              onClick={() => setTemplate(null)}
              className={cn(
                'flex flex-col items-start gap-2 rounded-lg border p-3 text-left transition-colors hover:bg-canvas-subtle',
                template === null ? 'border-brand-blue ring-2 ring-brand-blue/20' : 'border-line',
              )}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-dashed border-ink-faint text-ink-muted">
                <Plus className="h-5 w-5" />
              </span>
              <span className="text-sm font-medium">Blank project</span>
              <span className="text-xs text-ink-muted">Start from scratch</span>
            </button>
            {PROJECT_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={template === t.id}
                onClick={() => {
                  setTemplate(t.id);
                  setColor(t.color);
                }}
                className={cn(
                  'flex flex-col items-start gap-2 rounded-lg border p-3 text-left transition-colors hover:bg-canvas-subtle',
                  template === t.id ? 'border-brand-blue ring-2 ring-brand-blue/20' : 'border-line',
                )}
              >
                <ProjectIcon icon={t.icon} color={t.color} size="md" />
                <span className="text-sm font-medium">{t.name}</span>
                <span className="text-xs text-ink-muted">{t.description}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1.5 text-xs font-medium text-ink-muted">Default view</legend>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Default view">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                role="radio"
                aria-checked={view === v.id}
                onClick={() => setView(v.id)}
                className={cn(
                  'flex h-16 flex-col items-center justify-center gap-1 rounded-lg border text-sm transition-colors hover:bg-canvas-subtle',
                  view === v.id ? 'border-brand-blue text-brand-blue ring-2 ring-brand-blue/20' : 'border-line text-ink-2',
                )}
              >
                {v.icon}
                {v.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="flex gap-4">
          <label className="block flex-1">
            <span className="mb-1 block text-xs font-medium text-ink-muted">Team</span>
            <select className="input" aria-label="Team" value={team} onChange={(e) => setTeam(e.target.value)}>
              {Object.values(teams).map((t) => (
                <option key={t.gid} value={t.gid}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex-1">
            <span className="mb-1 block text-xs font-medium text-ink-muted">Color</span>
            <div className="flex h-9 items-center gap-1.5">
              {SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  aria-pressed={color === c}
                  onClick={() => setColor(c)}
                  className="flex h-6 w-6 items-center justify-center rounded-md text-white"
                  style={{ backgroundColor: COLOR_HEX[c] }}
                >
                  {color === c && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </button>
              ))}
            </div>
          </div>
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
