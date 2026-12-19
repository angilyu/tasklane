import { ArrowUpDown, Check, Filter, Layers, Plus } from 'lucide-react';
import { PopoverButton } from '@/components/Popover';
import type { CompletionFilter, GroupKey, SortKey, ViewOptions } from '@/lib/viewOptions';
import { cn } from '@/lib/cn';

const FILTERS: { id: CompletionFilter; label: string }[] = [
  { id: 'incomplete', label: 'Incomplete tasks' },
  { id: 'completed', label: 'Completed tasks' },
  { id: 'all', label: 'All tasks' },
];

const SORTS: { id: SortKey; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'due', label: 'Due date' },
  { id: 'alpha', label: 'Alphabetical' },
  { id: 'created', label: 'Creation date' },
];

const GROUP_LABELS: Record<GroupKey, string> = {
  sections: 'Sections',
  due: 'Due date',
  project: 'Project',
  assignee: 'Assignee',
  none: 'None',
};

function OptionMenu<T extends string>({
  label,
  icon,
  value,
  options,
  onChange,
  active,
}: {
  label: string;
  icon: React.ReactNode;
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  active: boolean;
}) {
  const current = options.find((o) => o.id === value);
  return (
    <PopoverButton
      label={`${label}: ${current?.label ?? ''}`}
      align="end"
      className={cn('btn btn-sm btn-ghost', active && 'bg-[#edf3ff] text-brand-blue hover:bg-[#e2ebff] hover:text-brand-blue')}
      content={(close) => (
        <div className="w-52" role="listbox" aria-label={label}>
          <div className="px-3 pb-1 text-2xs font-medium uppercase tracking-wide text-ink-muted">{label}</div>
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              role="option"
              aria-selected={o.id === value}
              className="menu-item"
              onClick={() => {
                onChange(o.id);
                close();
              }}
            >
              <span className="flex-1">{o.label}</span>
              {o.id === value && <Check className="h-4 w-4 text-brand-blue" />}
            </button>
          ))}
        </div>
      )}
    >
      {icon}
      {label}
      {active && current && <span className="-ml-1 font-normal">: {current.label}</span>}
    </PopoverButton>
  );
}

export function ViewToolbar({
  options,
  onChange,
  groups,
  onAddTask,
  addLabel = 'Add task',
  extra,
}: {
  options: ViewOptions;
  onChange: (next: ViewOptions) => void;
  groups: GroupKey[];
  onAddTask?: () => void;
  addLabel?: string;
  extra?: React.ReactNode;
}) {
  return (
    <div className="flex h-12 shrink-0 items-center gap-1 px-6">
      {onAddTask && (
        <button type="button" className="btn btn-sm btn-primary h-8 rounded-md" onClick={onAddTask}>
          <Plus className="h-4 w-4" /> {addLabel}
        </button>
      )}
      {extra}
      <span className="flex-1" />
      <OptionMenu
        label="Filter"
        icon={<Filter className="h-3.5 w-3.5" />}
        value={options.filter}
        options={FILTERS}
        active={options.filter !== 'incomplete'}
        onChange={(filter) => onChange({ ...options, filter })}
      />
      <OptionMenu
        label="Sort"
        icon={<ArrowUpDown className="h-3.5 w-3.5" />}
        value={options.sort}
        options={SORTS}
        active={options.sort !== 'none'}
        onChange={(sort) => onChange({ ...options, sort })}
      />
      <OptionMenu
        label="Group"
        icon={<Layers className="h-3.5 w-3.5" />}
        value={options.group}
        options={groups.map((g) => ({ id: g, label: GROUP_LABELS[g] }))}
        active={options.group !== 'sections'}
        onChange={(group) => onChange({ ...options, group })}
      />
    </div>
  );
}
