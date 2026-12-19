import { useMemo, useState } from 'react';
import {
  addMonths,
  differenceInCalendarDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { useStore } from '@/store';
import { useTaskPane } from '@/hooks/useTaskPane';
import { parseDateOnly, shiftDateOnly, toDateOnly } from '@/lib/dates';
import { COLOR_HEX } from '@/lib/colors';
import { cn } from '@/lib/cn';
import type { DateOnly, Gid, Task } from '@/types';

interface Props {
  tasks: Task[];
  onAddTask: (date: DateOnly, name: string) => void;
}

export function TaskCalendar({ tasks, onAddTask }: Props) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [adding, setAdding] = useState<DateOnly | null>(null);
  const updateTask = useStore((s) => s.updateTask);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const days = useMemo(() => eachDayOfInterval({ start: startOfWeek(month), end: endOfWeek(endOfMonth(month)) }), [month]);
  const byDay = useMemo(() => {
    const m = new Map<DateOnly, Task[]>();
    for (const t of tasks) {
      if (!t.due_on) continue;
      const list = m.get(t.due_on) ?? [];
      list.push(t);
      m.set(t.due_on, list);
    }
    for (const list of m.values()) list.sort((a, b) => Number(a.completed) - Number(b.completed));
    return m;
  }, [tasks]);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over) return;
    const t = tasks.find((x) => x.gid === active.id);
    const day = String(over.id);
    if (!t || t.due_on === day) return;
    if (t.start_on && t.due_on) {
      const span = differenceInCalendarDays(parseDateOnly(t.due_on), parseDateOnly(t.start_on));
      updateTask(t.gid, { start_on: shiftDateOnly(day, -span), due_on: day });
    } else updateTask(t.gid, { due_on: day });
  };

  return (
    <div className="flex h-full flex-col px-6 pb-4 pt-3">
      <div className="mb-3 flex items-center gap-2">
        <button type="button" className="btn btn-sm" onClick={() => setMonth(startOfMonth(new Date()))}>
          Today
        </button>
        <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button type="button" className="icon-btn" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}>
          <ChevronRight className="h-4 w-4" />
        </button>
        <h2 className="text-lg font-medium" aria-live="polite">
          {format(month, 'MMMM yyyy')}
        </h2>
      </div>
      <div className="grid grid-cols-7 border-l border-t border-line text-xs text-ink-muted">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="border-r border-line px-2 py-1.5">
            {d}
          </div>
        ))}
      </div>
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div
          className="grid flex-1 grid-cols-7 border-l border-line"
          style={{ gridAutoRows: 'minmax(112px, 1fr)' }}
          role="grid"
          aria-label="Calendar"
        >
          {days.map((day) => {
            const key = toDateOnly(day);
            return (
              <DayCell
                key={key}
                day={day}
                dateKey={key}
                inMonth={isSameMonth(day, month)}
                tasks={byDay.get(key) ?? []}
                adding={adding === key}
                onStartAdd={() => setAdding(key)}
                onStopAdd={() => setAdding(null)}
                onAdd={(name) => onAddTask(key, name)}
              />
            );
          })}
        </div>
      </DndContext>
    </div>
  );
}

function DayCell({
  day,
  dateKey,
  inMonth,
  tasks,
  adding,
  onStartAdd,
  onStopAdd,
  onAdd,
}: {
  day: Date;
  dateKey: DateOnly;
  inMonth: boolean;
  tasks: Task[];
  adding: boolean;
  onStartAdd: () => void;
  onStopAdd: () => void;
  onAdd: (name: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: dateKey });
  const isToday = isSameDay(day, new Date());
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? tasks : tasks.slice(0, 3);
  return (
    <div
      ref={setNodeRef}
      role="gridcell"
      aria-label={format(day, 'EEEE, MMMM d')}
      data-date={dateKey}
      onClick={(e) => {
        if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.dayBg) onStartAdd();
      }}
      className={cn(
        'group/day flex min-w-0 cursor-pointer flex-col gap-1 border-b border-r border-line p-1.5',
        !inMonth && 'bg-canvas-subtle',
        isOver && 'bg-brand-blue/5',
      )}
    >
      <div className="flex items-center justify-between" data-day-bg="true">
        <span
          className={cn(
            'flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs',
            isToday ? 'bg-coral-500 font-semibold text-white' : inMonth ? 'text-ink-2' : 'text-ink-faint',
          )}
        >
          {day.getDate() === 1 ? format(day, 'MMM d') : day.getDate()}
        </span>
        <button
          type="button"
          aria-label={`Add task on ${format(day, 'MMMM d')}`}
          onClick={onStartAdd}
          className="icon-btn h-5 w-5 text-xs opacity-0 group-hover/day:opacity-100 focus:opacity-100"
        >
          +
        </button>
      </div>
      {shown.map((t) => (
        <CalendarChip key={t.gid} task={t} />
      ))}
      {tasks.length > 3 && (
        <button type="button" className="text-left text-xs text-ink-muted hover:text-ink" onClick={() => setExpanded((x) => !x)}>
          {expanded ? 'Show less' : `+${tasks.length - 3} more`}
        </button>
      )}
      {adding && (
        <input
          autoFocus
          aria-label="New task name"
          placeholder="Task name"
          className="w-full rounded border border-brand-blue px-1.5 py-1 text-xs focus:outline-none"
          onKeyDown={(e) => {
            const el = e.target as HTMLInputElement;
            if (e.key === 'Enter' && el.value.trim()) {
              onAdd(el.value.trim());
              el.value = '';
              onStopAdd();
            }
            if (e.key === 'Escape') {
              e.stopPropagation();
              onStopAdd();
            }
          }}
          onBlur={(e) => {
            if (e.target.value.trim()) onAdd(e.target.value.trim());
            onStopAdd();
          }}
        />
      )}
      <div className="flex-1" data-day-bg="true" />
    </div>
  );
}

function CalendarChip({ task }: { task: Task }) {
  const { openTask } = useTaskPane();
  const color = useStore((s) => {
    const p = task.memberships[0] ? s.projects[task.memberships[0].project] : null;
    return p?.color ?? 'slate';
  });
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.gid as Gid });
  return (
    <button
      type="button"
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={() => openTask(task.gid)}
      style={{
        transform: transform ? `translate(${transform.x}px, ${transform.y}px)` : undefined,
        borderLeftColor: COLOR_HEX[color],
      }}
      className={cn(
        'flex w-full min-w-0 items-center gap-1 truncate rounded border border-l-[3px] border-line bg-white px-1.5 py-0.5 text-left text-xs shadow-sm hover:shadow-card',
        task.completed && 'text-ink-muted line-through',
        isDragging && 'z-10 opacity-80 shadow-card-hover',
      )}
      aria-label={task.name}
    >
      {task.completed && <Check className="h-3 w-3 shrink-0 text-brand-green" />}
      <span className="truncate">{task.name}</span>
    </button>
  );
}
