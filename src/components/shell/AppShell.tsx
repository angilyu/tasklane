import { lazy, Suspense, useEffect, useRef } from 'react';
import { Outlet } from 'react-router-dom';
import { TopBar } from './TopBar';
import { Sidebar } from './Sidebar';
import { useUi } from '@/store/ui';
import { useTaskPane } from '@/hooks/useTaskPane';
import { QuickAddModal } from '@/components/modals/QuickAddModal';
import { CreateProjectModal } from '@/components/modals/CreateProjectModal';
import { InviteModal } from '@/components/modals/InviteModal';
import { MessageModal } from '@/components/modals/MessageModal';
import { Celebration } from '@/components/Celebration';
import { Toasts } from '@/components/Toasts';
import { cn } from '@/lib/cn';

const TaskPane = lazy(() => import('@/components/pane/TaskPane'));

export function AppShell() {
  const collapsed = useUi((s) => s.sidebarCollapsed);
  const openQuickAdd = useUi((s) => s.openQuickAdd);
  const { taskId } = useTaskPane();
  const tabDown = useRef(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        tabDown.current = true;
        return;
      }
      if (tabDown.current && (e.key === 'q' || e.key === 'Q')) {
        e.preventDefault();
        tabDown.current = false;
        openQuickAdd();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('tasklane:focus-search'));
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Tab') tabDown.current = false;
    };
    const onBlur = () => (tabDown.current = false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [openQuickAdd]);

  return (
    <div className="flex h-full flex-col bg-side">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <Sidebar collapsed={collapsed} />
        <main
          id="main"
          className={cn(
            'relative flex min-w-0 flex-1 flex-col overflow-hidden bg-white',
            !collapsed && 'rounded-tl-xl',
          )}
        >
          <Outlet />
          {taskId && (
            <Suspense fallback={null}>
              <TaskPane key={taskId} taskId={taskId} />
            </Suspense>
          )}
        </main>
      </div>
      <QuickAddModal />
      <CreateProjectModal />
      <InviteModal />
      <MessageModal />
      <Celebration />
      <Toasts />
    </div>
  );
}
