import { useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isWithinInterval,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { parseDateOnly, toDateOnly } from '@/lib/dates';
import { cn } from '@/lib/cn';
import type { DateOnly } from '@/types';

/** Calendar for picking a due date, optionally with a start date. */
export function DatePickerPanel({
  start,
  due,
  onChange,
  onDone,
}: {
  start: DateOnly | null;
  due: DateOnly | null;
  onChange: (next: { start_on: DateOnly | null; due_on: DateOnly | null }) => void;
  onDone: () => void;
}) {
  const [month, setMonth] = useState(() => startOfMonth(due ? parseDateOnly(due) : new Date()));
  const [active, setActive] = useState<'start' | 'due'>('due');
  const [showStart, setShowStart] = useState(!!start);

  const days = eachDayOfInterval({ start: startOfWeek(month), end: endOfWeek(endOfMonth(month)) });
  const s = start ? parseDateOnly(start) : null;
  const d = due ? parseDateOnly(due) : null;

  const pick = (day: Date) => {
    const v = toDateOnly(day);
    if (active === 'start' && showStart) {
      const nextDue = due && v > due ? v : due;
      onChange({ start_on: v, due_on: nextDue ?? v });
      setActive('due');
    } else {
      onChange({ start_on: start && start > v ? v : start, due_on: v });
      if (!showStart) onDone();
    }
  };

  return (
    <div className="w-[280px] px-3 pb-2 pt-1" data-testid="date-picker">
      <div className="mb-2 flex gap-2">
        {showStart ? (
          <label className="flex-1">
            <span className="sr-only">Start date</span>
            <input
              type="date"
              aria-label="Start date"
              value={start ?? ''}
              onFocus={() => setActive('start')}
              onChange={(e) => onChange({ start_on: e.target.value || null, due_on: due ?? (e.target.value || null) })}
              className={cn('input h-8 px-2 text-xs', active === 'start' && 'border-brand-blue')}
            />
          </label>
        ) : (
          <button
            type="button"
            className="btn btn-sm btn-ghost flex-1 justify-start border-dashed !border-line-strong"
            onClick={() => {
              setShowStart(true);
              setActive('start');
            }}
          >
            Add start date
          </button>
        )}
        <label className="flex-1">
          <span className="sr-only">Due date</span>
          <input
            type="date"
            aria-label="Due date"
            value={due ?? ''}
            onFocus={() => setActive('due')}
            onChange={(e) => onChange({ start_on: start, due_on: e.target.value || null })}
            className={cn('input h-8 px-2 text-xs', active === 'due' && 'border-brand-blue')}
          />
        </label>
      </div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm font-medium">{format(month, 'MMMM yyyy')}</span>
        <span className="flex">
          <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" className="icon-btn" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}>
            <ChevronRight className="h-4 w-4" />
          </button>
        </span>
      </div>
      <div className="grid grid-cols-7 text-center text-2xs text-ink-faint">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((w) => (
          <span key={w} className="py-1">
            {w}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {days.map((day) => {
          const isDue = d && isSameDay(day, d);
          const isStart = s && isSameDay(day, s);
          const inRange = s && d && isWithinInterval(day, { start: s, end: d });
          const isToday = isSameDay(day, new Date());
          return (
            <button
              key={day.toISOString()}
              type="button"
              aria-label={format(day, 'EEEE, MMMM d, yyyy')}
              onClick={() => pick(day)}
              className={cn(
                'mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs transition-colors',
                !isSameMonth(day, month) && 'text-ink-faint',
                inRange && !isDue && !isStart && 'rounded-none bg-brand-blue/10',
                isDue || isStart ? 'bg-brand-blue font-semibold text-white' : 'hover:bg-canvas-hover',
                isToday && !isDue && !isStart && 'font-semibold text-coral-600',
              )}
            >
              {format(day, 'd')}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
        <button
          type="button"
          className="text-xs text-ink-muted hover:text-ink"
          onClick={() => {
            onChange({ start_on: null, due_on: null });
            onDone();
          }}
        >
          Clear
        </button>
        <span className="flex gap-1">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              onChange({ start_on: start, due_on: toDateOnly(new Date()) });
              onDone();
            }}
          >
            Today
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={onDone}>
            Done
          </button>
        </span>
      </div>
    </div>
  );
}
