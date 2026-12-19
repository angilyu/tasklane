import { useMemo, useState } from 'react';
import { CalendarDays, Check, UserRound, X } from 'lucide-react';
import { useStore } from '@/store';
import { Avatar } from './Avatar';
import { PopoverButton } from './Popover';
import { DatePickerPanel } from './DatePicker';
import { formatDue } from '@/lib/dates';
import { dueClass } from '@/lib/taskStyle';
import { PILL_STYLE } from '@/lib/colors';
import { cn } from '@/lib/cn';
import type { ColorName, Gid, Task } from '@/types';

export function UserPickerList({
  selected,
  onSelect,
  placeholder = 'Name or email',
  allowNone = true,
}: {
  selected: Gid | null;
  onSelect: (gid: Gid | null) => void;
  placeholder?: string;
  allowNone?: boolean;
}) {
  const users = useStore((s) => s.users);
  const me = useStore((s) => s.me);
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const all = Object.values(users).sort((a, b) => (a.gid === me ? -1 : b.gid === me ? 1 : a.name.localeCompare(b.name)));
    const query = q.trim().toLowerCase();
    return query ? all.filter((u) => u.name.toLowerCase().includes(query) || u.email.includes(query)) : all;
  }, [users, me, q]);
  return (
    <div className="w-72">
      <div className="px-2 pb-1.5">
        <input
          autoFocus
          className="input h-8"
          placeholder={placeholder}
          aria-label="Search people"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && list[0]) {
              e.preventDefault();
              onSelect(list[0].gid);
            }
          }}
        />
      </div>
      <div role="listbox" aria-label="People" className="scroll-thin max-h-64 overflow-y-auto">
        {list.map((u) => (
          <button
            key={u.gid}
            type="button"
            role="option"
            aria-selected={u.gid === selected}
            className="menu-item"
            onClick={() => onSelect(u.gid)}
          >
            <Avatar user={u} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate">
                {u.name}
                {u.gid === me && <span className="text-ink-muted"> (you)</span>}
              </span>
              <span className="block truncate text-xs text-ink-muted">{u.email}</span>
            </span>
            {u.gid === selected && <Check className="h-4 w-4 text-brand-blue" />}
          </button>
        ))}
        {list.length === 0 && <p className="px-3 py-2 text-xs text-ink-muted">No people match "{q}"</p>}
      </div>
      {allowNone && selected && (
        <>
          <div className="menu-sep" />
          <button type="button" className="menu-item text-ink-muted" onClick={() => onSelect(null)}>
            <X className="h-4 w-4" /> Remove assignee
          </button>
        </>
      )}
    </div>
  );
}

export function AssigneeField({ task, variant = 'cell' }: { task: Task; variant?: 'cell' | 'pane' | 'icon' }) {
  const user = useStore((s) => (task.assignee ? s.users[task.assignee] : null));
  const updateTask = useStore((s) => s.updateTask);
  return (
    <PopoverButton
      label={user ? `Assignee: ${user.name}` : 'Assign task'}
      title={user?.name ?? 'Assignee'}
      className={cn(
        'group/af flex min-w-0 items-center gap-2 rounded-md text-left',
        variant === 'cell' && 'h-full w-full px-2 hover:bg-canvas-hover',
        variant === 'pane' && 'h-8 px-2 hover:bg-canvas-hover',
        variant === 'icon' && 'rounded-full',
      )}
      content={(close) => (
        <UserPickerList
          selected={task.assignee}
          onSelect={(gid) => {
            updateTask(task.gid, { assignee: gid });
            close();
          }}
        />
      )}
    >
      {user ? (
        <>
          <Avatar user={user} size={variant === 'pane' ? 'md' : 'sm'} />
          {variant !== 'icon' && <span className="truncate text-sm">{user.name}</span>}
        </>
      ) : variant === 'icon' ? (
        <Avatar user={null} size="sm" />
      ) : (
        <span className="flex items-center gap-2 text-ink-faint">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-ink-faint">
            <UserRound className="h-3.5 w-3.5" />
          </span>
          <span className={cn('text-sm', variant === 'cell' && 'opacity-0 group-hover/af:opacity-100')}>
            {variant === 'pane' ? 'No assignee' : 'Assign'}
          </span>
        </span>
      )}
    </PopoverButton>
  );
}

export function DueField({ task, variant = 'cell' }: { task: Task; variant?: 'cell' | 'pane' | 'chip' }) {
  const updateTask = useStore((s) => s.updateTask);
  const label = formatDue(task.due_on, task.start_on);
  return (
    <PopoverButton
      label={label ? `Due date: ${label}` : 'Set due date'}
      className={cn(
        'group/df flex min-w-0 items-center gap-2 rounded-md text-left',
        variant === 'cell' && 'h-full w-full px-2 hover:bg-canvas-hover',
        variant === 'pane' && 'h-8 px-2 hover:bg-canvas-hover',
        variant === 'chip' && 'text-xs',
      )}
      content={(close) => (
        <DatePickerPanel
          start={task.start_on}
          due={task.due_on}
          onDone={close}
          onChange={(next) => updateTask(task.gid, next)}
        />
      )}
    >
      {label ? (
        <span className={cn('truncate', variant === 'chip' ? 'text-xs' : 'text-sm', dueClass(task))}>
          {variant === 'pane' && <CalendarDays className="mr-1.5 inline h-4 w-4 align-[-3px]" />}
          {label}
        </span>
      ) : (
        <span className="flex items-center gap-2 text-ink-faint">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-ink-faint">
            <CalendarDays className="h-3.5 w-3.5" />
          </span>
          <span className={cn('text-sm', variant === 'cell' && 'opacity-0 group-hover/df:opacity-100')}>
            {variant === 'pane' ? 'No due date' : 'Set date'}
          </span>
        </span>
      )}
    </PopoverButton>
  );
}

export function Pill({ color, children, className }: { color: ColorName; children: React.ReactNode; className?: string }) {
  const s = PILL_STYLE[color];
  return (
    <span
      className={cn('inline-flex max-w-full items-center truncate rounded-full px-2 py-px text-xs font-medium', className)}
      style={{ backgroundColor: s.bg, color: s.fg }}
    >
      {children}
    </span>
  );
}

export function EnumField({ task, field, variant = 'cell' }: { task: Task; field: Gid; variant?: 'cell' | 'pane' }) {
  const def = useStore((s) => s.customFields[field]);
  const setCustomField = useStore((s) => s.setCustomField);
  if (!def) return null;
  const value = def.enum_options.find((o) => o.gid === task.custom_fields[field]);
  return (
    <PopoverButton
      label={value ? `${def.name}: ${value.name}` : `Set ${def.name}`}
      className={cn(
        'group/ef flex h-full w-full min-w-0 items-center rounded-md text-left',
        variant === 'cell' ? 'px-2 hover:bg-canvas-hover' : 'h-8 px-2 hover:bg-canvas-hover',
      )}
      content={(close) => (
        <div className="w-52" role="listbox" aria-label={def.name}>
          {def.enum_options.map((o) => (
            <button
              key={o.gid}
              type="button"
              role="option"
              aria-selected={o.gid === value?.gid}
              className="menu-item"
              onClick={() => {
                setCustomField(task.gid, field, o.gid);
                close();
              }}
            >
              <Pill color={o.color}>{o.name}</Pill>
              <span className="flex-1" />
              {o.gid === value?.gid && <Check className="h-4 w-4 text-brand-blue" />}
            </button>
          ))}
          {value && (
            <>
              <div className="menu-sep" />
              <button
                type="button"
                className="menu-item text-ink-muted"
                onClick={() => {
                  setCustomField(task.gid, field, null);
                  close();
                }}
              >
                <X className="h-4 w-4" /> Clear
              </button>
            </>
          )}
        </div>
      )}
    >
      {value ? (
        <Pill color={value.color}>{value.name}</Pill>
      ) : (
        <span className={cn('text-sm text-ink-faint', variant === 'cell' && 'opacity-0 group-hover/ef:opacity-100')}>
          —
        </span>
      )}
    </PopoverButton>
  );
}
