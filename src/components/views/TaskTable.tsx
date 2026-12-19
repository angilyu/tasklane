import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  DndContext,
  DragOverlay,
  useDroppable,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  GitBranch,
  GripVertical,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Plus,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { TaskCheck } from '@/components/TaskCheck';
import { MenuItem, PopoverButton } from '@/components/Popover';
import { useContainerDnd, type Layout } from '@/hooks/useContainerDnd';
import { useCompleteTask, useTaskPane } from '@/hooks/useTaskPane';
import { isTypingTarget } from '@/lib/dom';
import { cn } from '@/lib/cn';
import type { Gid, Task } from '@/types';

export interface TableSection {
  id: string;
  name: string;
  tasks: Task[];
  /** Sections that can be renamed/deleted. */
  editable?: boolean;
}

export interface Column {
  key: string;
  label: string;
  width: number;
  render: (t: Task) => ReactNode;
}

interface Props {
  sections: TableSection[];
  columns: Column[];
  onCommitLayout: (layout: Layout) => void;
  onAddTask: (sectionId: string, name: string, after?: Gid | null) => Gid;
  onAddSection?: (name: string) => void;
  onRenameSection?: (id: string, name: string) => void;
  onDeleteSection?: (id: string) => void;
  dragDisabled?: boolean;
}

export function TaskTable({
  sections,
  columns,
  onCommitLayout,
  onAddTask,
  onAddSection,
  onRenameSection,
  onDeleteSection,
  dragDisabled,
}: Props) {
  const tasksById = useMemo(() => {
    const m = new Map<Gid, Task>();
    for (const s of sections) for (const t of s.tasks) m.set(t.gid, t);
    return m;
  }, [sections]);
  const base = useMemo<Layout>(
    () => Object.fromEntries(sections.map((s) => [s.id, s.tasks.map((t) => t.gid)])),
    [sections],
  );
  const dnd = useContainerDnd(base, onCommitLayout);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<Gid>>(new Set());
  const [anchor, setAnchor] = useState<Gid | null>(null);
  const [focusId, setFocusId] = useState<Gid | null>(null);
  const [addingIn, setAddingIn] = useState<string | null>(null);
  const [addingSection, setAddingSection] = useState(false);
  const { taskId, openTask } = useTaskPane();
  const complete = useCompleteTask();
  const deleteTasks = useStore((s) => s.deleteTasks);
  const toast = useUi((s) => s.toast);

  const flatIds = useMemo(
    () => sections.flatMap((s) => (collapsed.has(s.id) ? [] : dnd.layout[s.id] ?? [])),
    [sections, collapsed, dnd.layout],
  );

  // Keep selection in sync with the open pane.
  useEffect(() => {
    if (taskId && tasksById.has(taskId)) setSelected((s) => (s.size > 1 ? s : new Set([taskId])));
  }, [taskId, tasksById]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key !== 'Enter' || taskId) return;
      if (isTypingTarget(e.target) && !(e.target as HTMLElement).dataset.taskName) return;
      const ids = [...selected].filter((g) => tasksById.has(g));
      if (!ids.length) return;
      e.preventDefault();
      const allDone = ids.every((g) => tasksById.get(g)!.completed);
      ids.forEach((g) => complete(g, !allDone));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, taskId, tasksById, complete]);

  const onRowClick = (e: React.MouseEvent, gid: Gid) => {
    if (e.shiftKey && anchor) {
      const a = flatIds.indexOf(anchor);
      const b = flatIds.indexOf(gid);
      if (a >= 0 && b >= 0) {
        const [lo, hi] = a < b ? [a, b] : [b, a];
        setSelected(new Set(flatIds.slice(lo, hi + 1)));
        return;
      }
    }
    if (e.metaKey || e.ctrlKey) {
      setSelected((s) => {
        const n = new Set(s);
        if (n.has(gid)) n.delete(gid);
        else n.add(gid);
        return n;
      });
      setAnchor(gid);
      return;
    }
    setSelected(new Set([gid]));
    setAnchor(gid);
    openTask(gid);
  };

  const template = `minmax(300px,1fr) ${columns.map((c) => `${c.width}px`).join(' ')} 40px`;
  const selectedIds = [...selected].filter((g) => tasksById.has(g));
  const activeTask = dnd.activeId ? tasksById.get(dnd.activeId) : null;

  return (
    <div className="relative min-w-max pb-24" role="grid" aria-label="Task list">
      <div
        role="row"
        className="sticky top-0 z-10 grid h-9 border-b border-line bg-white text-xs text-ink-muted"
        style={{ gridTemplateColumns: template }}
      >
        <div role="columnheader" className="flex items-center pl-10">
          Task name
        </div>
        {columns.map((c) => (
          <div role="columnheader" key={c.key} className="flex items-center border-l border-line px-2">
            {c.label}
          </div>
        ))}
        <div className="border-l border-line" />
      </div>

      <DndContext
        sensors={dnd.sensors}
        collisionDetection={dnd.collisionDetection}
        {...dnd.handlers}
      >
        {sections.map((section) => {
          const ids = dnd.layout[section.id] ?? [];
          const isCollapsed = collapsed.has(section.id);
          return (
            <SectionBlock
              key={section.id}
              section={section}
              count={ids.length}
              collapsed={isCollapsed}
              onToggle={() =>
                setCollapsed((c) => {
                  const n = new Set(c);
                  if (n.has(section.id)) n.delete(section.id);
                  else n.add(section.id);
                  return n;
                })
              }
              onRename={onRenameSection && section.editable ? (name) => onRenameSection(section.id, name) : undefined}
              onDelete={onDeleteSection && section.editable ? () => onDeleteSection(section.id) : undefined}
              onAddTask={() => setAddingIn(section.id)}
            >
              {!isCollapsed && (
                <SortableContext items={ids} strategy={verticalListSortingStrategy}>
                  {ids.map((id) => {
                    const t = tasksById.get(id);
                    if (!t) return null;
                    return (
                      <SortableRow
                        key={id}
                        task={t}
                        template={template}
                        columns={columns}
                        selected={selected.has(id)}
                        autoFocus={focusId === id}
                        dragDisabled={dragDisabled}
                        onClick={onRowClick}
                        onEnter={() => {
                          const gid = onAddTask(section.id, '', id);
                          setFocusId(gid);
                        }}
                        onEmptyBlur={() => {
                          if (!t.name.trim()) deleteTasks([t.gid]);
                        }}
                      />
                    );
                  })}
                  {addingIn === section.id ? (
                    <DraftRow
                      template={template}
                      onSubmit={(name) => {
                        onAddTask(section.id, name, ids[ids.length - 1] ?? null);
                      }}
                      onClose={() => setAddingIn(null)}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingIn(section.id)}
                      className="flex h-9 w-full items-center pl-10 text-left text-sm text-ink-muted hover:bg-canvas-subtle"
                    >
                      Add task…
                    </button>
                  )}
                </SortableContext>
              )}
            </SectionBlock>
          );
        })}
        <DragOverlay className="pointer-events-none">
          {activeTask ? (
            <div className="flex h-9 items-center gap-2 rounded-md bg-white px-3 shadow-card-hover">
              <CheckCircle2 className="h-4 w-4 text-ink-faint" />
              <span className="text-sm">{activeTask.name}</span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {onAddSection &&
        (addingSection ? (
          <div className="flex items-center gap-2 py-3 pl-3">
            <input
              autoFocus
              aria-label="New section name"
              placeholder="Section name"
              className="input h-8 w-72 text-base font-semibold"
              onKeyDown={(e) => {
                const v = (e.target as HTMLInputElement).value.trim();
                if (e.key === 'Enter' && v) {
                  onAddSection(v);
                  setAddingSection(false);
                } else if (e.key === 'Escape') {
                  e.stopPropagation();
                  setAddingSection(false);
                }
              }}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v) onAddSection(v);
                setAddingSection(false);
              }}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAddingSection(true)}
            className="mt-3 flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-ink-muted hover:bg-canvas-hover hover:text-ink"
          >
            <Plus className="h-4 w-4" /> Add section
          </button>
        ))}

      {selectedIds.length > 1 && (
        <div
          role="toolbar"
          aria-label="Bulk actions"
          className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 animate-pop-in items-center gap-1 rounded-xl bg-ink px-3 py-2 text-sm text-white shadow-pop"
        >
          <span className="px-2 font-medium">{selectedIds.length} tasks selected</span>
          <button
            type="button"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-white/10"
            onClick={() => {
              selectedIds.forEach((g) => complete(g, true));
              setSelected(new Set());
            }}
          >
            <CheckCircle2 className="h-4 w-4" /> Mark complete
          </button>
          <button
            type="button"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-white/10"
            onClick={() => {
              deleteTasks(selectedIds);
              toast(`Deleted ${selectedIds.length} tasks`);
              setSelected(new Set());
            }}
          >
            <Trash2 className="h-4 w-4" /> Delete
          </button>
          <button
            type="button"
            aria-label="Clear selection"
            className="ml-1 rounded-md p-1 hover:bg-white/10"
            onClick={() => setSelected(new Set())}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function SectionBlock({
  section,
  count,
  collapsed,
  onToggle,
  onRename,
  onDelete,
  onAddTask,
  children,
}: {
  section: TableSection;
  count: number;
  collapsed: boolean;
  onToggle: () => void;
  onRename?: (name: string) => void;
  onDelete?: () => void;
  onAddTask: () => void;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: section.id });
  const [editing, setEditing] = useState(false);
  return (
    <section ref={setNodeRef} aria-label={section.name} className={cn('mt-4', isOver && 'bg-canvas-subtle')}>
      <div className="group/sec flex h-10 items-center gap-1 border-b border-line pl-2">
        <button
          type="button"
          className="icon-btn h-6 w-6"
          aria-label={collapsed ? `Expand ${section.name}` : `Collapse ${section.name}`}
          aria-expanded={!collapsed}
          onClick={onToggle}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {editing && onRename ? (
          <input
            autoFocus
            defaultValue={section.name}
            aria-label="Section name"
            className="input h-7 w-64 text-base font-semibold"
            onBlur={(e) => {
              onRename(e.target.value);
              setEditing(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
              if (e.key === 'Escape') {
                e.stopPropagation();
                setEditing(false);
              }
            }}
          />
        ) : (
          <h3
            className="cursor-default text-base font-semibold"
            onDoubleClick={() => onRename && setEditing(true)}
          >
            {section.name}
          </h3>
        )}
        <span className="ml-1 text-xs text-ink-faint">{count}</span>
        <span className="ml-2 flex opacity-0 transition-opacity focus-within:opacity-100 group-hover/sec:opacity-100">
          <button type="button" className="icon-btn h-6 w-6" aria-label={`Add task to ${section.name}`} onClick={onAddTask}>
            <Plus className="h-4 w-4" />
          </button>
          {(onRename || onDelete) && (
            <PopoverButton
              label={`${section.name} section actions`}
              className="icon-btn h-6 w-6"
              content={(close) => (
                <div>
                  {onRename && (
                    <MenuItem
                      icon={<Pencil className="h-4 w-4" />}
                      onClick={() => {
                        close();
                        setEditing(true);
                      }}
                    >
                      Rename section
                    </MenuItem>
                  )}
                  {onDelete && (
                    <MenuItem
                      danger
                      icon={<Trash2 className="h-4 w-4" />}
                      onClick={() => {
                        close();
                        onDelete();
                      }}
                    >
                      Delete section
                    </MenuItem>
                  )}
                </div>
              )}
            >
              <MoreHorizontal className="h-4 w-4" />
            </PopoverButton>
          )}
        </span>
      </div>
      {children}
    </section>
  );
}

const SortableRow = memo(function SortableRow({
  task,
  template,
  columns,
  selected,
  autoFocus,
  dragDisabled,
  onClick,
  onEnter,
  onEmptyBlur,
}: {
  task: Task;
  template: string;
  columns: Column[];
  selected: boolean;
  autoFocus: boolean;
  dragDisabled?: boolean;
  onClick: (e: React.MouseEvent, gid: Gid) => void;
  onEnter: () => void;
  onEmptyBlur: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: task.gid,
    disabled: dragDisabled,
  });
  const subCount = useStore((s) => {
    let n = 0;
    for (const t of Object.values(s.tasks)) if (t.parent === task.gid) n += 1;
    return n;
  });
  const commentCount = useStore((s) => {
    let n = 0;
    for (const st of Object.values(s.stories)) if (st.task === task.gid && st.type === 'comment') n += 1;
    return n;
  });

  return (
    <div
      ref={setNodeRef}
      role="row"
      aria-selected={selected}
      data-task-row={task.gid}
      style={{ gridTemplateColumns: template, transform: CSS.Translate.toString(transform), transition }}
      onClick={(e) => {
        const el = e.target as HTMLElement;
        const modifier = e.metaKey || e.ctrlKey || e.shiftKey;
        if (el.closest('button, a, textarea, select, [role="dialog"]')) return;
        if (el.closest('input') && !modifier) return;
        if (modifier) e.preventDefault();
        onClick(e, task.gid);
      }}
      className={cn(
        'group/row grid h-9 cursor-pointer border-b border-line-soft text-sm',
        selected ? 'bg-[#edf3ff]' : 'hover:bg-canvas-subtle',
        isDragging && 'opacity-40',
      )}
    >
      <div role="gridcell" className="flex min-w-0 items-center gap-1.5 pr-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Drag ${task.name}`}
          className={cn(
            'flex h-6 w-5 shrink-0 cursor-grab items-center justify-center text-ink-faint opacity-0 group-hover/row:opacity-100',
            dragDisabled && 'invisible',
          )}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <TaskCheck task={task} />
        <TaskNameInput task={task} autoFocus={autoFocus} onEnter={onEnter} onEmptyBlur={onEmptyBlur} />
        <span className="flex shrink-0 items-center gap-2 text-xs text-ink-muted">
          {subCount > 0 && (
            <span className="flex items-center gap-0.5" title={`${subCount} subtasks`}>
              {subCount}
              <GitBranch className="h-3.5 w-3.5" />
            </span>
          )}
          {commentCount > 0 && (
            <span className="flex items-center gap-0.5" title={`${commentCount} comments`}>
              {commentCount}
              <MessageSquare className="h-3.5 w-3.5" />
            </span>
          )}
          {task.likes.length > 0 && (
            <span className="flex items-center gap-0.5" title={`${task.likes.length} likes`}>
              {task.likes.length}
              <ThumbsUp className="h-3.5 w-3.5" />
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={(e) => onClick(e, task.gid)}
          className="ml-1 hidden shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-xs text-ink-muted hover:bg-line-soft hover:text-ink group-hover/row:flex"
          aria-label={`Open details for ${task.name}`}
        >
          Details <ChevronRight className="h-3 w-3" />
        </button>
      </div>
      {columns.map((c) => (
        <div role="gridcell" key={c.key} className="flex min-w-0 items-center border-l border-line-soft">
          {c.render(task)}
        </div>
      ))}
      <div className="border-l border-line-soft" />
    </div>
  );
});

export function TaskNameInput({
  task,
  autoFocus,
  onEnter,
  onEmptyBlur,
  className,
}: {
  task: Task;
  autoFocus?: boolean;
  onEnter?: () => void;
  onEmptyBlur?: () => void;
  className?: string;
}) {
  const updateTask = useStore((s) => s.updateTask);
  const [value, setValue] = useState(task.name);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => setValue(task.name), [task.name]);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);
  const commit = () => {
    const v = value.trim();
    if (v && v !== task.name) updateTask(task.gid, { name: v });
    if (!v) {
      if (task.name) setValue(task.name);
      else onEmptyBlur?.();
    }
  };
  return (
    <input
      ref={ref}
      data-task-name="true"
      aria-label="Task name"
      value={value}
      placeholder="Write a task name"
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !(e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          commit();
          if (value.trim()) onEnter?.();
        } else if (e.key === 'Escape') {
          e.stopPropagation();
          setValue(task.name);
          ref.current?.blur();
        }
      }}
      className={cn(
        'min-w-0 flex-1 truncate rounded border border-transparent bg-transparent px-1 py-0.5 text-sm hover:border-line-strong focus:border-brand-blue focus:bg-white focus:outline-none',
        task.completed && 'text-ink-muted',
        className,
      )}
    />
  );
}

function DraftRow({
  template,
  onSubmit,
  onClose,
}: {
  template: string;
  onSubmit: (name: string) => void;
  onClose: () => void;
}) {
  const [value, setValue] = useState('');
  return (
    <div className="grid h-9 border-b border-line-soft bg-white" style={{ gridTemplateColumns: template }}>
      <div className="flex items-center gap-1.5 pl-[26px] pr-2">
        <span className="h-[18px] w-[18px] shrink-0 rounded-full border border-ink-faint" />
        <input
          autoFocus
          aria-label="New task name"
          placeholder="Write a task name"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (value.trim()) {
                onSubmit(value.trim());
                setValue('');
              } else onClose();
            } else if (e.key === 'Escape') {
              e.stopPropagation();
              onClose();
            }
          }}
          onBlur={() => {
            if (value.trim()) onSubmit(value.trim());
            onClose();
          }}
          className="min-w-0 flex-1 rounded border border-brand-blue bg-white px-1 py-0.5 text-sm focus:outline-none"
        />
      </div>
    </div>
  );
}
