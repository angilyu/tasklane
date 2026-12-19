import { useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import type { Gid } from '@/types';

/** The task detail pane is addressed with `?task=<gid>` on any page. */
export function useTaskPane() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const taskId = params.get('task');

  const openTask = useCallback(
    (gid: Gid) => {
      const next = new URLSearchParams(location.search);
      next.set('task', gid);
      navigate({ pathname: location.pathname, search: `?${next.toString()}` });
    },
    [location.pathname, location.search, navigate],
  );

  const closeTask = useCallback(() => {
    const next = new URLSearchParams(location.search);
    next.delete('task');
    const s = next.toString();
    navigate({ pathname: location.pathname, search: s ? `?${s}` : '' });
  }, [location.pathname, location.search, navigate]);

  return { taskId, openTask, closeTask };
}

export function useCompleteTask() {
  const setCompleted = useStore((s) => s.setCompleted);
  const celebrate = useUi((s) => s.celebrate);
  return useCallback(
    (gid: Gid, completed: boolean) => {
      setCompleted(gid, completed);
      if (completed) celebrate();
    },
    [setCompleted, celebrate],
  );
}

export function taskUrl(gid: Gid, task: { memberships: { project: Gid }[] } | undefined): string {
  const project = task?.memberships[0]?.project;
  return project ? `/0/project/${project}/list?task=${gid}` : `/0/my-tasks/list?task=${gid}`;
}
