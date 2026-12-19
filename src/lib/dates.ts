import {
  addDays,
  differenceInCalendarDays,
  format,
  formatDistanceToNowStrict,
  isSameYear,
  isValid,
  parseISO,
  startOfDay,
} from 'date-fns';
import type { DateOnly } from '@/types';

export function toDateOnly(d: Date): DateOnly {
  return format(d, 'yyyy-MM-dd');
}

export function today(): DateOnly {
  return toDateOnly(new Date());
}

export function parseDateOnly(value: DateOnly): Date {
  return startOfDay(parseISO(value));
}

export function shiftDateOnly(value: DateOnly, days: number): DateOnly {
  return toDateOnly(addDays(parseDateOnly(value), days));
}

export function relativeDate(offsetDays: number, base: Date = new Date()): DateOnly {
  return toDateOnly(addDays(startOfDay(base), offsetDays));
}

export function isOverdue(due: DateOnly | null, completed = false): boolean {
  if (!due || completed) return false;
  return differenceInCalendarDays(parseDateOnly(due), new Date()) < 0;
}

export function daysFromToday(due: DateOnly): number {
  return differenceInCalendarDays(parseDateOnly(due), new Date());
}

/** Short due date label ("Today", "Tomorrow", "Friday", "Dec 20"). */
export function formatDue(due: DateOnly | null, start?: DateOnly | null): string {
  if (!due) return '';
  if (start && start !== due) {
    const s = parseDateOnly(start);
    const d = parseDateOnly(due);
    const thisYear = isSameYear(s, new Date()) && isSameYear(d, new Date());
    if (format(s, 'yyyy-MM') === format(d, 'yyyy-MM')) return `${format(s, 'MMM d')} – ${format(d, thisYear ? 'd' : 'd, yyyy')}`;
    if (isSameYear(s, d) && !thisYear) return `${format(s, 'MMM d')} – ${format(d, 'MMM d, yyyy')}`;
    return `${format(s, 'MMM d')} – ${format(d, 'MMM d')}`;
  }
  return formatSingle(due);
}

function formatSingle(value: DateOnly): string {
  const d = parseDateOnly(value);
  if (!isValid(d)) return '';
  const diff = differenceInCalendarDays(d, new Date());
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1 && diff < 7) return format(d, 'EEEE');
  return isSameYear(d, new Date()) ? format(d, 'MMM d') : format(d, 'MMM d, yyyy');
}

export function timeAgo(iso: string): string {
  const d = parseISO(iso);
  const secs = (Date.now() - d.getTime()) / 1000;
  if (secs < 45) return 'Just now';
  return `${formatDistanceToNowStrict(d)} ago`;
}

export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
