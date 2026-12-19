import { useMemo, useRef, useState, useEffect } from 'react';
import { addDays, differenceInCalendarDays, format, isSameDay, isWeekend, startOfWeek } from 'date-fns';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useStore } from '@/store';
import { useTaskPane } from '@/hooks/useTaskPane';
import { Avatar } from '@/components/Avatar';
import { parseDateOnly, shiftDateOnly, toDateOnly } from '@/lib/dates';
import { COLOR_HEX } from '@/lib/colors';
import { cn } from '@/lib/cn';
import type { ColorName, Gid, Task } from '@/types';

export interface TimelineGroup {
  id: string;
  name: string;
  tasks: Task[];
}

const DAY = 36;
const LIGHT = new Set<ColorName>(['yellow', 'amber', 'lime', 'aqua', 'magenta', 'teal']);
const ROW = 40;

export function Timeline({ groups, color }: { groups: TimelineGroup[]; color: ColorName }) {
  const users = useStore((s) => s.users);
  const updateTask = useStore((s) => s.updateTask);
  const { openTask } = useTaskPane();
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);
  const justDragged = useRef(false);
  const [drag, setDrag] = useState<{ gid: Gid; startX: number; delta: number; mode: 'move' | 'end' } | null>(null);
  const dragRef = useRef(drag);
  dragRef.current = drag;

  const { start, days } = useMemo(() => {
    const all = groups.flatMap((g) => g.tasks);
    const dates = all.flatMap((t) => [t.start_on, t.due_on]).filter(Boolean) as string[];
    const today = new Date();
    let min = addDays(today, -14);
    let max = addDays(today, 42);
    for (const d of dates) {
      const x = parseDateOnly(d);
      if (x < min) min = x;
      if (x > max) max = x;
    }
    const s = startOfWeek(addDays(min, -3));
    const count = differenceInCalendarDays(addDays(max, 10), s);
    return { start: s, days: Array.from({ length: count }, (_, i) => addDays(s, i)) };
  }, [groups]);

  // Scroll so that "today" is visible near the left edge on first render.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = Math.max(0, differenceInCalendarDays(new Date(), start) * DAY - 5 * DAY);
  }, [start]);

  const months = useMemo(() => {
    const out: { label: string; span: number }[] = [];
    for (const d of days) {
      const label = format(d, 'MMMM yyyy');
      if (out.length && out[out.length - 1].label === label) out[out.length - 1].span += 1;
      else out.push({ label, span: 1 });
    }
    return out;
  }, [days]);

  useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => setDrag((d) => (d ? { ...d, delta: Math.round((e.clientX - d.startX) / DAY) } : d));
    const onUp = () => {
      const d = dragRef.current;
      setDrag(null);
      if (!d || d.delta === 0) return;
      justDragged.current = true;
      setTimeout(() => (justDragged.current = false), 0);
      const t = groups.flatMap((g) => g.tasks).find((x) => x.gid === d.gid);
      if (!t?.due_on) return;
      if (d.mode === 'move') {
        updateTask(t.gid, {
          start_on: t.start_on ? shiftDateOnly(t.start_on, d.delta) : null,
          due_on: shiftDateOnly(t.due_on, d.delta),
        });
      } else {
        const nextDue = shiftDateOnly(t.due_on, d.delta);
        const s0 = t.start_on ?? t.due_on;
        if (nextDue >= s0) updateTask(t.gid, { start_on: s0, due_on: nextDue });
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [drag, groups, updateTask]);

  const todayX = differenceInCalendarDays(new Date(), start) * DAY;
  const width = days.length * DAY;

  const rows: ({ kind: 'group'; group: TimelineGroup } | { kind: 'task'; task: Task })[] = [];
  for (const g of groups) {
    rows.push({ kind: 'group', group: g });
    if (!collapsed.has(g.id)) for (const t of g.tasks) rows.push({ kind: 'task', task: t });
  }

  return (
    <div className="flex h-full min-h-0" aria-label="Timeline">
      <div className="w-72 shrink-0 border-r border-line">
        <div className="h-[56px] border-b border-line" />
        <div>
          {rows.map((r) =>
            r.kind === 'group' ? (
              <button
                key={r.group.id}
                type="button"
                onClick={() =>
                  setCollapsed((c) => {
                    const n = new Set(c);
                    if (n.has(r.group.id)) n.delete(r.group.id);
                    else n.add(r.group.id);
                    return n;
                  })
                }
                className="flex w-full items-center gap-1 border-b border-line-soft px-3 text-left text-sm font-semibold hover:bg-canvas-subtle"
                style={{ height: ROW }}
                aria-expanded={!collapsed.has(r.group.id)}
              >
                {collapsed.has(r.group.id) ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                {r.group.name}
                <span className="ml-1 text-xs font-normal text-ink-faint">{r.group.tasks.length}</span>
              </button>
            ) : (
              <button
                key={r.task.gid}
                type="button"
                onClick={() => openTask(r.task.gid)}
                className={cn(
                  'flex w-full items-center gap-2 truncate border-b border-line-soft pl-8 pr-3 text-left text-sm hover:bg-canvas-subtle',
                  r.task.completed && 'text-ink-muted line-through',
                )}
                style={{ height: ROW }}
              >
                <span className="truncate">{r.task.name}</span>
              </button>
            ),
          )}
        </div>
      </div>
      <div ref={scrollRef} className="scroll-thin relative min-w-0 flex-1 overflow-x-auto">
        <div style={{ width }} className="relative">
          <div className="sticky top-0 z-10 bg-white">
            <div className="flex h-7 border-b border-line text-xs font-medium text-ink-2">
              {months.map((m, i) => (
                <div key={i} style={{ width: m.span * DAY }} className="shrink-0 truncate border-r border-line px-2 leading-7">
                  {m.label}
                </div>
              ))}
            </div>
            <div className="flex h-7 border-b border-line text-2xs text-ink-muted">
              {days.map((d) => (
                <div
                  key={d.toISOString()}
                  style={{ width: DAY }}
                  className={cn('flex shrink-0 items-center justify-center', d.getDay() === 0 && 'border-l border-line')}
                >
                  <span
                    className={cn(
                      'flex h-5 min-w-5 items-center justify-center rounded-full px-1',
                      isSameDay(d, new Date()) && 'bg-coral-500 font-semibold text-white',
                    )}
                  >
                    {format(d, 'd')}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="pointer-events-none absolute bottom-0 top-[56px] flex">
            {days.map((d) => (
              <div
                key={d.toISOString()}
                style={{ width: DAY }}
                className={cn('h-full shrink-0', isWeekend(d) && 'bg-canvas-subtle', d.getDay() === 0 && 'border-l border-line-soft')}
              />
            ))}
          </div>
          <div
            className="pointer-events-none absolute bottom-0 top-[56px] z-20 w-0.5 -translate-x-1/2 bg-coral-500"
            style={{ left: todayX + DAY / 2 }}
            aria-label="Today"
            data-testid="today-line"
          />
          <div className="relative">
            {rows.map((r) => {
              if (r.kind === 'group') return <div key={r.group.id} style={{ height: ROW }} className="border-b border-line-soft" />;
              const t = r.task;
              if (!t.due_on)
                return (
                  <div
                    key={t.gid}
                    style={{ height: ROW }}
                    className="group/tr relative border-b border-line-soft"
                    onDoubleClick={(e) => {
                      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                      const idx = Math.floor((e.clientX - rect.left) / DAY);
                      updateTask(t.gid, { due_on: toDateOnly(addDays(start, idx)) });
                    }}
                  >
                    <span className="absolute left-2 top-1/2 hidden -translate-y-1/2 text-xs text-ink-faint group-hover/tr:inline" style={{ left: todayX }}>
                      Double-click to schedule
                    </span>
                  </div>
                );
              const s = parseDateOnly(t.start_on ?? t.due_on);
              const e = parseDateOnly(t.due_on);
              const d = drag?.gid === t.gid ? drag : null;
              const left = (differenceInCalendarDays(s, start) + (d?.mode === 'move' ? d.delta : 0)) * DAY;
              const span = differenceInCalendarDays(e, s) + 1 + (d?.mode === 'end' ? d.delta : 0);
              const projectColor = COLOR_HEX[color];
              return (
                <div key={t.gid} style={{ height: ROW }} className="relative border-b border-line-soft">
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`${t.name}, ${format(s, 'MMM d')} to ${format(e, 'MMM d')}`}
                    data-timeline-bar={t.gid}
                    onPointerDown={(ev) => {
                      ev.preventDefault();
                      setDrag({ gid: t.gid, startX: ev.clientX, delta: 0, mode: 'move' });
                    }}
                    onClick={() => {
                      if (!justDragged.current) openTask(t.gid);
                    }}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter') openTask(t.gid);
                    }}
                    className={cn(
                      'group/bar absolute top-1.5 flex h-7 cursor-grab items-center gap-1.5 overflow-hidden rounded-md px-1.5 text-xs font-medium text-white shadow-sm active:cursor-grabbing',
                      d && 'ring-2 ring-brand-blue/40',
                    )}
                    style={{
                      left,
                      width: Math.max(span, 1) * DAY - 4,
                      backgroundColor: t.completed ? '#c9cbcd' : projectColor,
                    }}
                  >
                    {t.assignee && <Avatar user={users[t.assignee]} size="xs" ring />}
                    <span className={cn('truncate', t.completed || LIGHT.has(color) ? 'text-ink' : 'text-white')}>{t.name}</span>
                    <span
                      aria-hidden="true"
                      onPointerDown={(ev) => {
                        ev.stopPropagation();
                        ev.preventDefault();
                        setDrag({ gid: t.gid, startX: ev.clientX, delta: 0, mode: 'end' });
                      }}
                      className="absolute inset-y-0 right-0 w-2 cursor-ew-resize opacity-0 group-hover/bar:bg-black/10 group-hover/bar:opacity-100"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
