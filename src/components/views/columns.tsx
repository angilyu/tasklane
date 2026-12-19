import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AvatarStack } from '@/components/Avatar';
import { ColorChip } from '@/components/ProjectIcon';
import { DueField } from '@/components/Fields';
import { useStore } from '@/store';
import type { Column } from '@/components/views/TaskTable';
import type { Task } from '@/types';
import { Globe2, Lock } from 'lucide-react';

/** Column definitions shared by My tasks style lists. */
export function useMyTaskColumns(): Column[] {
  const projects = useStore((s) => s.projects);
  const me = useStore((s) => s.me);
  return useMemo<Column[]>(
    () => [
      { key: 'due', label: 'Due date', width: 140, render: (t: Task) => <DueField task={t} /> },
      {
        key: 'collaborators',
        label: 'Collaborators',
        width: 140,
        render: (t: Task) => {
          const others = t.followers.filter((f) => f !== me && f !== t.assignee);
          return others.length ? (
            <span className="px-2">
              <AvatarStack gids={others} max={3} size="sm" />
            </span>
          ) : null;
        },
      },
      {
        key: 'projects',
        label: 'Projects',
        width: 180,
        render: (t: Task) => (
          <span className="flex min-w-0 gap-1 px-2">
            {t.memberships.slice(0, 2).map((m) => {
              const p = projects[m.project];
              return p ? (
                <Link
                  key={m.project}
                  to={`/0/project/${p.gid}`}
                  className="flex min-w-0 items-center gap-1.5 truncate rounded-full bg-canvas-subtle px-2 py-0.5 text-xs text-ink-2 hover:bg-line-soft"
                >
                  <ColorChip color={p.color} />
                  <span className="truncate">{p.name}</span>
                </Link>
              ) : null;
            })}
          </span>
        ),
      },
      {
        key: 'visibility',
        label: 'Task visibility',
        width: 140,
        render: (t: Task) => (
          <span className="flex items-center gap-1.5 px-2 text-xs text-ink-muted">
            {t.memberships.length || t.parent ? (
              <>
                <Globe2 className="h-3.5 w-3.5" /> My workspace
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" /> Only me
              </>
            )}
          </span>
        ),
      },
    ],
    [projects, me],
  );
}

export function usePersistentState<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  return [
    value,
    (v: T) => {
      setValue(v);
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {
        // Ignore storage quota or privacy mode errors.
      }
    },
  ];
}
