import { useMemo, useState } from 'react';
import { Archive, ArchiveRestore, CheckCheck, Inbox as InboxIcon } from 'lucide-react';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { Avatar } from '@/components/Avatar';
import { ColorChip } from '@/components/ProjectIcon';
import { TaskCheck } from '@/components/TaskCheck';
import { useTaskPane } from '@/hooks/useTaskPane';
import { inboxThreads, storyText, type InboxThread } from '@/lib/selectors';
import { timeAgo } from '@/lib/dates';
import { cn } from '@/lib/cn';

export default function InboxPage() {
  const stories = useStore((s) => s.stories);
  const tasks = useStore((s) => s.tasks);
  const me = useStore((s) => s.me);
  const inbox = useStore((s) => s.inbox);
  const markRead = useStore((s) => s.markRead);
  const [tab, setTab] = useState<'activity' | 'archive'>('activity');
  const [onlyUnread, setOnlyUnread] = useState(false);
  const threads = useMemo(
    () => inboxThreads({ stories, tasks, me, inbox }, tab).filter((t) => !onlyUnread || t.unread > 0),
    [stories, tasks, me, inbox, tab, onlyUnread],
  );
  const unreadIds = threads.flatMap((t) => t.stories.filter((s) => s.created_by !== me).map((s) => s.gid));

  return (
    <div className="flex h-full flex-col">
      <header className="shrink-0 border-b border-line px-6 pt-3">
        <h1 className="text-xl font-medium">Inbox</h1>
        <div role="tablist" aria-label="Inbox tabs" className="mt-1 flex gap-5">
          {(['activity', 'archive'] as const).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn('tab capitalize', tab === t && 'tab-active')}>
              {t}
            </button>
          ))}
        </div>
      </header>
      <div className="flex h-12 shrink-0 items-center gap-2 px-6">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-2">
          <input type="checkbox" checked={onlyUnread} onChange={(e) => setOnlyUnread(e.target.checked)} />
          Unread only
        </label>
        <span className="flex-1" />
        {tab === 'activity' && (
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => markRead(unreadIds)}>
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </button>
        )}
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto bg-canvas-subtle">
        <ul className="mx-auto max-w-[820px] space-y-3 px-6 py-5" aria-label="Notifications">
          {threads.map((t) => (
            <Thread key={t.task.gid} thread={t} archived={tab === 'archive'} />
          ))}
        </ul>
        {threads.length === 0 && (
          <div className="mt-20 flex flex-col items-center text-center text-ink-muted">
            <InboxIcon className="h-12 w-12" strokeWidth={1.5} />
            <p className="mt-3 text-base font-medium text-ink-2">{tab === 'archive' ? 'Nothing archived' : "You're all caught up"}</p>
            <p className="mt-1 text-sm">Updates on tasks you follow show up here.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Thread({ thread, archived }: { thread: InboxThread; archived: boolean }) {
  const users = useStore((s) => s.users);
  const projects = useStore((s) => s.projects);
  const me = useStore((s) => s.me);
  const markRead = useStore((s) => s.markRead);
  const setArchived = useStore((s) => s.setArchived);
  const toast = useUi((s) => s.toast);
  const { openTask } = useTaskPane();
  const { task, stories, unread } = thread;
  const project = task.memberships[0] ? projects[task.memberships[0].project] : null;
  const recent = stories.slice(-4);
  const ids = stories.map((s) => s.gid);

  return (
    <li
      data-thread={task.gid}
      className={cn('card group cursor-pointer bg-white p-4 transition-shadow hover:shadow-card-hover', unread > 0 && 'border-l-4 border-l-brand-blue')}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        markRead(ids);
        openTask(task.gid);
      }}
    >
      <div className="flex items-start gap-3">
        <TaskCheck task={task} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          {project && (
            <div className="mb-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
              <ColorChip color={project.color} /> {project.name}
            </div>
          )}
          <div className={cn('text-[15px]', unread > 0 ? 'font-semibold' : 'font-medium')}>
            {task.name || 'Untitled task'}
            {unread > 0 && <span className="sr-only"> (unread)</span>}
          </div>
        </div>
        <button
          type="button"
          aria-label={archived ? `Move "${task.name}" to inbox` : `Archive "${task.name}"`}
          onClick={() => {
            setArchived(ids, !archived);
            toast(archived ? 'Moved back to inbox' : 'Notification archived');
          }}
          className="icon-btn opacity-60 group-hover:opacity-100"
        >
          {archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
        </button>
      </div>
      <ol className="mt-3 space-y-2 pl-7">
        {stories.length > recent.length && (
          <li className="text-xs text-ink-muted">
            {stories.length - recent.length} earlier update{stories.length - recent.length === 1 ? '' : 's'}
          </li>
        )}
        {recent.map((s) => {
          const u = users[s.created_by];
          const name = s.created_by === me ? 'You' : (u?.name ?? 'Someone');
          return (
            <li key={s.gid} className="flex items-start gap-2.5 text-sm">
              <Avatar user={u} size="sm" />
              <div className="min-w-0 flex-1">
                {s.type === 'comment' ? (
                  <>
                    <span className="font-medium">{name}</span> <span className="text-xs text-ink-muted">{timeAgo(s.created_at)}</span>
                    <p className="mt-0.5 rounded-md bg-canvas-subtle px-3 py-2 text-ink-2">{s.text}</p>
                  </>
                ) : (
                  <span className="text-ink-2">
                    <span className="font-medium text-ink">{name}</span> {storyText(s.text, users[me]?.name ?? '')}{' '}
                    <span className="text-xs text-ink-muted">· {timeAgo(s.created_at)}</span>
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </li>
  );
}
