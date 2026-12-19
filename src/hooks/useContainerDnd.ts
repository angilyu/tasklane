import { useCallback, useMemo, useState } from 'react';
import {
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type CollisionDetection,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import type { Gid } from '@/types';

export type Layout = Record<string, Gid[]>;

/**
 * Multi-container sortable state (sections/columns of tasks).
 * Items move between containers live while dragging; the final layout is committed once on drop.
 */
export function useContainerDnd(base: Layout, onCommit: (changed: Layout) => void) {
  const [draft, setDraft] = useState<Layout | null>(null);
  const [activeId, setActiveId] = useState<Gid | null>(null);
  const layout = draft ?? base;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const find = useCallback(
    (l: Layout, id: string): string | undefined => (id in l ? id : Object.keys(l).find((k) => l[k].includes(id))),
    [],
  );

  const onDragStart = useCallback(
    (e: DragStartEvent) => {
      setActiveId(String(e.active.id));
      setDraft(base);
    },
    [base],
  );

  const onDragOver = useCallback(
    ({ active, over }: DragOverEvent) => {
      if (!over) return;
      setDraft((cur) => {
        const l = cur ?? base;
        const from = find(l, String(active.id));
        const to = find(l, String(over.id));
        if (!from || !to || from === to) return l;
        const fromItems = l[from].filter((x) => x !== active.id);
        const toItems = [...l[to]];
        const overIndex = toItems.indexOf(String(over.id));
        const below =
          over.rect && active.rect.current.translated
            ? active.rect.current.translated.top > over.rect.top + over.rect.height / 2
            : false;
        const index = overIndex >= 0 ? overIndex + (below ? 1 : 0) : toItems.length;
        toItems.splice(index, 0, String(active.id));
        return { ...l, [from]: fromItems, [to]: toItems };
      });
    },
    [base, find],
  );

  const reset = useCallback(() => {
    setDraft(null);
    setActiveId(null);
  }, []);

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      const l = draft ?? base;
      let final = l;
      if (over) {
        const from = find(l, String(active.id));
        const to = find(l, String(over.id));
        if (from && to && from === to) {
          const oldIndex = l[from].indexOf(String(active.id));
          const newIndex = l[to].indexOf(String(over.id));
          if (newIndex >= 0 && oldIndex !== newIndex) final = { ...l, [to]: arrayMove(l[to], oldIndex, newIndex) };
        }
      } else {
        final = base;
      }
      const changed: Layout = {};
      for (const k of Object.keys(final)) {
        const a = final[k];
        const b = base[k] ?? [];
        if (a.length !== b.length || a.some((x, i) => x !== b[i])) changed[k] = a;
      }
      if (Object.keys(changed).length) onCommit(changed);
      reset();
    },
    [draft, base, find, onCommit, reset],
  );

  const collisionDetection: CollisionDetection = closestCorners;

  return useMemo(
    () => ({
      layout,
      activeId,
      sensors,
      collisionDetection,
      handlers: { onDragStart, onDragOver, onDragEnd, onDragCancel: reset },
    }),
    [layout, activeId, sensors, collisionDetection, onDragStart, onDragOver, onDragEnd, reset],
  );
}
