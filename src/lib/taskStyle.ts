import { daysFromToday, isOverdue } from '@/lib/dates';
import type { Task } from '@/types';

export function dueClass(task: Pick<Task, 'due_on' | 'completed'>): string {
  if (!task.due_on) return 'text-ink-muted';
  if (task.completed) return 'text-ink-muted';
  if (isOverdue(task.due_on)) return 'text-red-600';
  const d = daysFromToday(task.due_on);
  if (d <= 1) return 'text-brand-green';
  return 'text-ink-2';
}
