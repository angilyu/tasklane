import { Check } from 'lucide-react';
import { useCompleteTask } from '@/hooks/useTaskPane';
import { cn } from '@/lib/cn';
import type { Task } from '@/types';

export function TaskCheck({ task, size = 'md', className }: { task: Task; size?: 'sm' | 'md'; className?: string }) {
  const complete = useCompleteTask();
  const dim = size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]';
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={task.completed}
      aria-label={task.completed ? `Mark "${task.name}" incomplete` : `Mark "${task.name}" complete`}
      onClick={(e) => {
        e.stopPropagation();
        complete(task.gid, !task.completed);
      }}
      className={cn(
        'group/check inline-flex shrink-0 items-center justify-center rounded-full border transition-colors',
        dim,
        task.completed
          ? 'animate-check-pop border-brand-green bg-brand-green text-white'
          : 'border-ink-faint text-transparent hover:border-brand-green hover:bg-brand-green/10 hover:text-brand-green',
        className,
      )}
    >
      <Check className="h-3 w-3" strokeWidth={3} />
    </button>
  );
}
