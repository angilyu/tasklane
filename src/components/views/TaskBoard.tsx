import { useMemo, useState } from 'react';
import { DndContext, DragOverlay, useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowRightLeft, GitBranch, MoreHorizontal, Pencil, Plus, ThumbsUp, Trash2 } from 'lucide-react';
import { useStore } from '@/store';
import { TaskCheck } from '@/components/TaskCheck';
import { Avatar } from '@/components/Avatar';
import { Pill } from '@/components/Fields';
import { dueClass } from '@/lib/taskStyle';
import { MenuItem, PopoverButton } from '@/components/Popover';
import { useContainerDnd, type Layout } from '@/hooks/useContainerDnd';
import { useTaskPane } from '@/hooks/useTaskPane';
import { formatDue } from '@/lib/dates';
import { cn } from '@/lib/cn';
import type { Gid, Task } from '@/types';

export interface BoardColumn {
  id: string;
  name: string;
  tasks: Task[];
  editable?: boolean;
}

interface Props {
  columns: BoardColumn[];
  fields?: Gid[];
  onCommitLayout: (layout: Layout) => void;
  onAddTask: (columnId: string, name: string) => void;
  onAddColumn?: (name: string) => void;
  onRenameColumn?: (id: string, name: string) => void;
  onDeleteColumn?: (id: string) => void;
}

export function TaskBoard({ columns, fields = [], onCommitLayout, onAddTask, onAddColumn, onRenameColumn, onDeleteColumn }: Props) {
  const tasksById = useMemo(() => {
    const m = new Map<Gid, Task>();
    for (const c of columns) for (const t of c.tasks) m.set(t.gid, t);
    return m;
  }, [columns]);
  const base = useMemo<Layout>(() => Object.fromEntries(columns.map((c) => [c.id, c.tasks.map((t) => t.gid)])), [columns]);
  const dnd = useContainerDnd(base, onCommitLayout);
  const [addingColumn, setAddingColumn] = useState(false);
  const active = dnd.activeId ? tasksById.get(dnd.activeId) : null;

  const moveTo = (taskGid: Gid, target: string) => {
    const from = Object.keys(base).find((k) => base[k].includes(taskGid));
    if (!from || from === target) return;
    onCommitLayout({ [from]: base[from].filter((x) => x !== taskGid), [target]: [...base[target], taskGid] });
  };

  return (
    <div className="flex h-full items-start gap-3 overflow-x-auto px-6 pb-6 pt-4 scroll-thin" aria-label="Board">
      <DndContext sensors={dnd.sensors} collisionDetection={dnd.collisionDetection} {...dnd.handlers}>
        {columns.map((col) => (
          <Column
            key={col.id}
            column={col}
            ids={dnd.layout[col.id] ?? []}
            tasksById={tasksById}
            fields={fields}
            allColumns={columns}
            onAddTask={(name) => onAddTask(col.id, name)}
            onMoveTo={moveTo}
            onRename={onRenameColumn && col.editable ? (n) => onRenameColumn(col.id, n) : undefined}
            onDelete={onDeleteColumn && col.editable ? () => onDeleteColumn(col.id) : undefined}
          />
        ))}
        <DragOverlay className="pointer-events-none">{active ? <Card task={active} fields={fields} overlay /> : null}</DragOverlay>
      </DndContext>
      {onAddColumn && (
        <div className="w-[280px] shrink-0">
          {addingColumn ? (
            <input
              autoFocus
              aria-label="New section name"
              placeholder="Section name"
              className="input font-semibold"
              onKeyDown={(e) => {
                const v = (e.target as HTMLInputElement).value.trim();
                if (e.key === 'Enter' && v) {
                  onAddColumn(v);
                  setAddingColumn(false);
                }
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  setAddingColumn(false);
                }
              }}
              onBlur={(e) => {
                if (e.target.value.trim()) onAddColumn(e.target.value.trim());
                setAddingColumn(false);
              }}
            />
          ) : (
            <button
              type="button"
              onClick={() => setAddingColumn(true)}
              className="flex h-10 w-full items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-ink-muted hover:bg-canvas-hover hover:text-ink"
            >
              <Plus className="h-4 w-4" /> Add section
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Column({
  column,
  ids,
  tasksById,
  fields,
  allColumns,
  onAddTask,
  onMoveTo,
  onRename,
  onDelete,
}: {
  column: BoardColumn;
  ids: Gid[];
  tasksById: Map<Gid, Task>;
  fields: Gid[];
  allColumns: BoardColumn[];
  onAddTask: (name: string) => void;
  onMoveTo: (task: Gid, column: string) => void;
  onRename?: (name: string) => void;
  onDelete?: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  return (
    <section
      aria-label={column.name}
      data-column={column.name}
      className={cn(
        'group/col flex max-h-full w-[280px] shrink-0 flex-col rounded-xl bg-canvas-subtle',
        isOver && 'ring-2 ring-brand-blue/30',
      )}
    >
      <header className="flex h-11 items-center gap-1 px-3">
        {editing && onRename ? (
          <input
            autoFocus
            defaultValue={column.name}
            aria-label="Section name"
            className="input h-7 font-semibold"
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
          <h3 className="truncate text-sm font-semibold" onDoubleClick={() => onRename && setEditing(true)}>
            {column.name}
          </h3>
        )}
        <span className="text-xs text-ink-faint">{ids.length}</span>
        <span className="flex-1" />
        <button type="button" className="icon-btn h-6 w-6" aria-label={`Add task to ${column.name}`} onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4" />
        </button>
        {(onRename || onDelete) && (
          <PopoverButton
            label={`${column.name} section actions`}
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
      </header>
      <div ref={setNodeRef} className="scroll-thin flex min-h-[60px] flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {ids.map((id) => {
            const t = tasksById.get(id);
            return t ? (
              <SortableCard key={id} task={t} fields={fields} columns={allColumns} currentColumn={column.id} onMoveTo={onMoveTo} />
            ) : null;
          })}
        </SortableContext>
        {adding ? (
          <div className="rounded-lg bg-white p-3 shadow-card">
            <textarea
              autoFocus
              aria-label="New task name"
              placeholder="Write a task name"
              rows={2}
              className="w-full resize-none text-sm focus:outline-none"
              onKeyDown={(e) => {
                const el = e.target as HTMLTextAreaElement;
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (el.value.trim()) {
                    onAddTask(el.value.trim());
                    el.value = '';
                  } else setAdding(false);
                }
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  setAdding(false);
                }
              }}
              onBlur={(e) => {
                if (e.target.value.trim()) onAddTask(e.target.value.trim());
                setAdding(false);
              }}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex h-9 items-center justify-center gap-1 rounded-lg text-sm text-ink-muted opacity-70 hover:bg-canvas-hover hover:text-ink hover:opacity-100 group-hover/col:opacity-100"
          >
            <Plus className="h-4 w-4" /> Add task
          </button>
        )}
      </div>
    </section>
  );
}

function SortableCard({
  task,
  fields,
  columns,
  currentColumn,
  onMoveTo,
}: {
  task: Task;
  fields: Gid[];
  columns: BoardColumn[];
  currentColumn: string;
  onMoveTo: (task: Gid, column: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.gid });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(isDragging && 'opacity-40')}
      {...attributes}
      {...listeners}
      role="article"
      aria-roledescription="Draggable task card"
      aria-label={task.name}
      tabIndex={0}
    >
      <Card task={task} fields={fields} columns={columns} currentColumn={currentColumn} onMoveTo={onMoveTo} />
    </div>
  );
}

function Card({
  task,
  fields,
  overlay,
  columns,
  currentColumn,
  onMoveTo,
}: {
  task: Task;
  fields: Gid[];
  overlay?: boolean;
  columns?: BoardColumn[];
  currentColumn?: string;
  onMoveTo?: (task: Gid, column: string) => void;
}) {
  const users = useStore((s) => s.users);
  const customFields = useStore((s) => s.customFields);
  const subtasks = useStore((s) => {
    let total = 0;
    let done = 0;
    for (const t of Object.values(s.tasks))
      if (t.parent === task.gid) {
        total += 1;
        if (t.completed) done += 1;
      }
    return `${done}/${total}`;
  });
  const [done, total] = subtasks.split('/').map(Number);
  const { openTask } = useTaskPane();
  const pills = fields
    .map((f) => customFields[f]?.enum_options.find((o) => o.gid === task.custom_fields[f]))
    .filter(Boolean);
  return (
    <div
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        openTask(task.gid);
      }}
      data-task-card={task.gid}
      className={cn(
        'group/card cursor-pointer rounded-lg border border-transparent bg-white p-3 shadow-card transition-shadow hover:shadow-card-hover',
        overlay && 'rotate-2 shadow-card-hover',
        task.completed && 'opacity-70',
      )}
    >
      <div className="flex items-start gap-2">
        <TaskCheck task={task} className="mt-0.5" />
        <span className={cn('min-w-0 flex-1 break-words text-sm', task.completed && 'text-ink-muted')}>{task.name}</span>
        {columns && onMoveTo && (
          <PopoverButton
            label={`Actions for ${task.name}`}
            className="icon-btn -mr-1 -mt-1 h-6 w-6 opacity-0 group-hover/card:opacity-100 focus:opacity-100"
            align="end"
            content={(close) => (
              <div>
                <div className="px-3 pb-1 pt-0.5 text-2xs font-medium uppercase tracking-wide text-ink-muted">Move to section</div>
                {columns
                  .filter((c) => c.id !== currentColumn)
                  .map((c) => (
                    <MenuItem
                      key={c.id}
                      icon={<ArrowRightLeft className="h-4 w-4" />}
                      onClick={() => {
                        close();
                        onMoveTo(task.gid, c.id);
                      }}
                    >
                      {c.name}
                    </MenuItem>
                  ))}
              </div>
            )}
          >
            <MoreHorizontal className="h-4 w-4" />
          </PopoverButton>
        )}
      </div>
      {pills.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {pills.map((o) => (
            <Pill key={o!.gid} color={o!.color}>
              {o!.name}
            </Pill>
          ))}
        </div>
      )}
      {(task.assignee || task.due_on || total > 0 || task.likes.length > 0) && (
        <div className="mt-2.5 flex items-center gap-2 text-xs">
          {task.assignee && <Avatar user={users[task.assignee]} size="xs" />}
          {task.due_on && <span className={dueClass(task)}>{formatDue(task.due_on, task.start_on)}</span>}
          <span className="flex-1" />
          {total > 0 && (
            <span className="flex items-center gap-0.5 text-ink-muted" title="Subtasks">
              {done}/{total} <GitBranch className="h-3.5 w-3.5" />
            </span>
          )}
          {task.likes.length > 0 && (
            <span className="flex items-center gap-0.5 text-ink-muted">
              {task.likes.length} <ThumbsUp className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
