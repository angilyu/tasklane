import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  ChevronRight,
  Copy,
  Link2,
  MoreHorizontal,
  Plus,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { useCompleteTask, useTaskPane } from '@/hooks/useTaskPane';
import { useEscape } from '@/lib/escape';
import { AssigneeField, DueField, EnumField, UserPickerList } from '@/components/Fields';
import { dueClass } from '@/lib/taskStyle';
import { Avatar, AvatarStack } from '@/components/Avatar';
import { MenuItem, PopoverButton } from '@/components/Popover';
import { TaskCheck } from '@/components/TaskCheck';
import { ColorChip } from '@/components/ProjectIcon';
import { storyText, subtasksOf, taskStories } from '@/lib/selectors';
import { formatDue, timeAgo } from '@/lib/dates';
import { cn } from '@/lib/cn';
import type { Gid, Story, Task, User } from '@/types';

export default function TaskPane({ taskId }: { taskId: Gid }) {
  const task = useStore((s) => s.tasks[taskId]);
  const { closeTask } = useTaskPane();
  useEscape(closeTask);

  if (!task) {
    return (
      <aside className="absolute inset-y-0 right-0 z-30 flex w-[min(640px,100%)] animate-slide-in flex-col items-center justify-center border-l border-line bg-white shadow-pane">
        <p className="text-ink-muted">This task was deleted or does not exist.</p>
        <button type="button" className="btn mt-3" onClick={closeTask}>
          Close
        </button>
      </aside>
    );
  }
  return <PaneBody task={task} onClose={closeTask} />;
}

function PaneBody({ task, onClose }: { task: Task; onClose: () => void }) {
  const me = useStore((s) => s.me);
  const users = useStore((s) => s.users);
  const projects = useStore((s) => s.projects);
  const tasks = useStore((s) => s.tasks);
  const order = useStore((s) => s.order);
  const stories = useStore((s) => s.stories);
  const customFields = useStore((s) => s.customFields);
  const toggleLike = useStore((s) => s.toggleLike);
  const toggleFollow = useStore((s) => s.toggleFollow);
  const duplicateTask = useStore((s) => s.duplicateTask);
  const deleteTasks = useStore((s) => s.deleteTasks);
  const toast = useUi((s) => s.toast);
  const complete = useCompleteTask();
  const { openTask } = useTaskPane();

  const parent = task.parent ? tasks[task.parent] : null;
  const subtasks = useMemo(() => subtasksOf({ tasks, order }, task.gid), [tasks, order, task.gid]);
  const feed = useMemo(() => taskStories({ stories }, task.gid), [stories, task.gid]);
  const fieldIds = useMemo(() => {
    const ids = new Set<Gid>();
    for (const m of task.memberships) for (const f of projects[m.project]?.custom_field_settings ?? []) ids.add(f);
    return [...ids].filter((f) => customFields[f]);
  }, [task.memberships, projects, customFields]);
  const liked = task.likes.includes(me);
  const following = task.followers.includes(me);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !e.defaultPrevented) {
        e.preventDefault();
        complete(task.gid, !task.completed);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [task.gid, task.completed, complete]);

  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?task=${task.gid}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard access can be denied; the toast still confirms the action.
    }
    toast('Task link copied to clipboard');
  };

  return (
    <aside
      aria-label="Task details"
      data-testid="task-pane"
      className="absolute inset-y-0 right-0 z-30 flex w-[min(640px,100%)] animate-slide-in flex-col border-l border-line bg-white shadow-pane"
    >
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-5">
        <button
          type="button"
          onClick={() => complete(task.gid, !task.completed)}
          aria-pressed={task.completed}
          className={cn(
            'btn btn-sm h-8 gap-1.5',
            task.completed && 'border-brand-green bg-[#e0f2e9] text-[#2c6247] hover:bg-[#d3ecdf]',
          )}
        >
          <Check className="h-4 w-4" />
          {task.completed ? 'Completed' : 'Mark complete'}
        </button>
        <span className="flex-1" />
        <button
          type="button"
          aria-pressed={liked}
          aria-label={liked ? 'Unlike task' : 'Like task'}
          onClick={() => toggleLike(task.gid)}
          className={cn('icon-btn w-auto gap-1 px-1.5', liked && 'text-brand-blue')}
        >
          <ThumbsUp className={cn('h-4 w-4', liked && 'fill-brand-blue/20')} />
          {task.likes.length > 0 && (
            <span className="text-xs" data-testid="like-count">
              {task.likes.length}
            </span>
          )}
        </button>
        <button type="button" className="icon-btn" aria-label="Copy task link" onClick={copyLink}>
          <Link2 className="h-4 w-4" />
        </button>
        <PopoverButton
          label="More task actions"
          className="icon-btn"
          align="end"
          content={(close) => (
            <div className="w-56">
              <MenuItem
                icon={<Copy className="h-4 w-4" />}
                onClick={() => {
                  close();
                  const copy = duplicateTask(task.gid);
                  if (copy) {
                    toast('Task duplicated');
                    openTask(copy);
                  }
                }}
              >
                Duplicate task
              </MenuItem>
              <MenuItem
                icon={following ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                onClick={() => {
                  close();
                  toggleFollow(task.gid);
                }}
              >
                {following ? 'Leave task' : 'Follow task'}
              </MenuItem>
              <MenuItem
                icon={<Link2 className="h-4 w-4" />}
                onClick={() => {
                  close();
                  void copyLink();
                }}
              >
                Copy task link
              </MenuItem>
              <div className="menu-sep" />
              <MenuItem
                danger
                icon={<Trash2 className="h-4 w-4" />}
                onClick={() => {
                  close();
                  deleteTasks([task.gid]);
                  toast(`Deleted "${task.name}"`);
                  if (parent) openTask(parent.gid);
                  else onClose();
                }}
              >
                Delete task
              </MenuItem>
            </div>
          )}
        >
          <MoreHorizontal className="h-4 w-4" />
        </PopoverButton>
        <button type="button" className="icon-btn" aria-label="Close details" onClick={onClose}>
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        <div className="px-6 pb-6 pt-4">
          {parent && (
            <button
              type="button"
              onClick={() => openTask(parent.gid)}
              className="mb-2 flex items-center gap-1 text-xs text-ink-muted hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {parent.name}
            </button>
          )}
          {task.completed && (
            <div className="mb-3 flex items-center gap-2 rounded-md bg-[#e0f2e9] px-3 py-2 text-sm text-[#2c6247]">
              <Check className="h-4 w-4" /> This task was completed
              {task.completed_at ? ` ${timeAgo(task.completed_at).toLowerCase()}` : ''}.
            </div>
          )}
          <TitleEditor task={task} />

          <dl className="mt-4 space-y-1">
            <FieldRow label="Assignee">
              <AssigneeField task={task} variant="pane" />
            </FieldRow>
            <FieldRow label="Due date">
              <DueField task={task} variant="pane" />
            </FieldRow>
            <FieldRow label="Projects">
              <ProjectsField task={task} />
            </FieldRow>
            <FieldRow label="Dependencies">
              <DependenciesField task={task} />
            </FieldRow>
            {fieldIds.map((f) => (
              <FieldRow key={f} label={customFields[f].name}>
                <div className="w-48">
                  <EnumField task={task} field={f} variant="pane" />
                </div>
              </FieldRow>
            ))}
          </dl>

          <div className="mt-5">
            <h3 className="mb-1.5 text-xs text-ink-muted">Description</h3>
            <DescriptionEditor task={task} />
          </div>

          <SubtaskList task={task} subtasks={subtasks} />
        </div>

        <ActivityFeed feed={feed} users={users} me={me} />
      </div>

      <CommentComposer task={task} />
    </aside>
  );
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-9 items-center">
      <dt className="field-label">{label}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}

function TitleEditor({ task }: { task: Task }) {
  const updateTask = useStore((s) => s.updateTask);
  const [value, setValue] = useState(task.name);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => setValue(task.name), [task.name]);
  useEffect(() => {
    const el = ref.current;
    if (el) {
      el.style.height = '0px';
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [value]);
  const commit = () => {
    const v = value.trim();
    if (v && v !== task.name) updateTask(task.gid, { name: v });
    else setValue(task.name);
  };
  return (
    <textarea
      ref={ref}
      aria-label="Task title"
      rows={1}
      value={value}
      placeholder="Write a task name"
      onChange={(e) => setValue(e.target.value.replace(/\n/g, ''))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          (e.target as HTMLTextAreaElement).blur();
        }
      }}
      className={cn(
        '-mx-2 w-[calc(100%+16px)] resize-none overflow-hidden rounded-md border border-transparent px-2 py-1 text-2xl font-medium leading-tight hover:border-line-strong focus:border-brand-blue focus:outline-none',
        task.completed && 'text-ink-muted',
      )}
    />
  );
}

function DescriptionEditor({ task }: { task: Task }) {
  const updateTask = useStore((s) => s.updateTask);
  const [value, setValue] = useState(task.notes);
  useEffect(() => setValue(task.notes), [task.notes]);
  return (
    <textarea
      aria-label="Task description"
      value={value}
      placeholder="What is this task about?"
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => value !== task.notes && updateTask(task.gid, { notes: value })}
      className="-mx-2 min-h-[88px] w-[calc(100%+16px)] resize-y rounded-md border border-transparent px-2 py-1.5 text-sm leading-relaxed hover:border-line-strong focus:border-brand-blue focus:outline-none"
    />
  );
}

function ProjectsField({ task }: { task: Task }) {
  const projects = useStore((s) => s.projects);
  const sections = useStore((s) => s.sections);
  const moveTask = useStore((s) => s.moveTask);
  const addToProject = useStore((s) => s.addToProject);
  const removeFromProject = useStore((s) => s.removeFromProject);
  if (task.parent) return <span className="px-2 text-sm text-ink-muted">Inherited from the parent task</span>;
  const others = Object.values(projects).filter((p) => !task.memberships.some((m) => m.project === p.gid) && !p.archived);
  return (
    <div className="flex flex-col items-start gap-0.5">
      {task.memberships.map((m) => {
        const p = projects[m.project];
        if (!p) return null;
        return (
          <div key={m.project} className="group/pm flex items-center gap-2 rounded-md px-2 py-1 hover:bg-canvas-hover">
            <ColorChip color={p.color} />
            <Link to={`/0/project/${p.gid}`} className="text-sm hover:underline">
              {p.name}
            </Link>
            <select
              aria-label={`Section in ${p.name}`}
              value={m.section}
              onChange={(e) => moveTask(task.gid, p.gid, e.target.value)}
              className="rounded border border-transparent bg-transparent py-0 pl-1 pr-6 text-xs text-ink-muted hover:border-line-strong focus:outline-none"
            >
              {p.sections.map((s) => (
                <option key={s} value={s}>
                  {sections[s]?.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label={`Remove from ${p.name}`}
              onClick={() => removeFromProject(task.gid, p.gid)}
              className="icon-btn h-5 w-5 opacity-0 group-hover/pm:opacity-100 focus:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
      <PopoverButton
        label="Add to projects"
        className="rounded-md px-2 py-1 text-sm text-ink-muted hover:bg-canvas-hover hover:text-ink"
        content={(close) => (
          <div className="max-h-72 w-64 overflow-y-auto">
            {others.length === 0 && <p className="px-3 py-2 text-xs text-ink-muted">Already in every project</p>}
            {others.map((p) => (
              <MenuItem
                key={p.gid}
                icon={<ColorChip color={p.color} />}
                onClick={() => {
                  addToProject(task.gid, p.gid);
                  close();
                }}
              >
                {p.name}
              </MenuItem>
            ))}
          </div>
        )}
      >
        Add to projects
      </PopoverButton>
    </div>
  );
}

function DependenciesField({ task }: { task: Task }) {
  const tasks = useStore((s) => s.tasks);
  const addDependency = useStore((s) => s.addDependency);
  const removeDependency = useStore((s) => s.removeDependency);
  const { openTask } = useTaskPane();
  const [q, setQ] = useState('');
  const candidates = Object.values(tasks)
    .filter((t) => t.gid !== task.gid && !task.dependencies.includes(t.gid) && !t.parent && t.name)
    .filter((t) => t.name.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 8);
  return (
    <div className="flex flex-col items-start gap-0.5">
      {task.dependencies.map((d) => {
        const t = tasks[d];
        if (!t) return null;
        return (
          <div key={d} className="group/dep flex items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-canvas-hover">
            <span className="rounded bg-[#fcecd2] px-1.5 text-2xs font-medium text-[#8a5a12]">Blocked by</span>
            <button type="button" onClick={() => openTask(d)} className={cn('hover:underline', t.completed && 'line-through')}>
              {t.name}
            </button>
            <button
              type="button"
              aria-label={`Remove dependency ${t.name}`}
              onClick={() => removeDependency(task.gid, d)}
              className="icon-btn h-5 w-5 opacity-0 group-hover/dep:opacity-100 focus:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
      <PopoverButton
        label="Add dependencies"
        className="rounded-md px-2 py-1 text-sm text-ink-muted hover:bg-canvas-hover hover:text-ink"
        content={(close) => (
          <div className="w-80">
            <div className="px-2 pb-1.5">
              <input
                autoFocus
                className="input h-8"
                aria-label="Find a task"
                placeholder="Find a blocking task"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <div className="max-h-64 overflow-y-auto">
              {candidates.map((t) => (
                <MenuItem
                  key={t.gid}
                  onClick={() => {
                    addDependency(task.gid, t.gid);
                    setQ('');
                    close();
                  }}
                >
                  <span className="block truncate">{t.name}</span>
                </MenuItem>
              ))}
            </div>
          </div>
        )}
      >
        Add dependencies
      </PopoverButton>
    </div>
  );
}

function SubtaskList({ task, subtasks }: { task: Task; subtasks: Task[] }) {
  const createTask = useStore((s) => s.createTask);
  const updateTask = useStore((s) => s.updateTask);
  const users = useStore((s) => s.users);
  const { openTask } = useTaskPane();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const submit = () => {
    if (!draft.trim()) return;
    createTask({ name: draft.trim(), parent: task.gid });
    setDraft('');
  };
  return (
    <section className="mt-6" aria-label="Subtasks">
      <h3 className="mb-1.5 text-xs text-ink-muted">Subtasks</h3>
      {subtasks.length > 0 && (
        <ul className="border-t border-line">
          {subtasks.map((s) => (
            <li
              key={s.gid}
              data-subtask={s.gid}
              className="group/sub flex h-9 items-center gap-2 border-b border-line px-1 text-sm hover:bg-canvas-subtle"
            >
              <TaskCheck task={s} size="sm" />
              <input
                aria-label="Subtask name"
                defaultValue={s.name}
                key={s.name}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v && v !== s.name) updateTask(s.gid, { name: v });
                }}
                onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                className={cn(
                  'min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 hover:border-line-strong focus:border-brand-blue focus:outline-none',
                  s.completed && 'text-ink-muted line-through',
                )}
              />
              {s.due_on && <span className={cn('text-xs', dueClass(s))}>{formatDue(s.due_on)}</span>}
              {s.assignee && <Avatar user={users[s.assignee]} size="xs" />}
              <button
                type="button"
                aria-label={`Open subtask ${s.name}`}
                onClick={() => openTask(s.gid)}
                className="icon-btn h-6 w-6 opacity-0 group-hover/sub:opacity-100 focus:opacity-100"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {adding ? (
        <div className="flex h-9 items-center gap-2 border-b border-line px-1">
          <span className="h-4 w-4 rounded-full border border-ink-faint" />
          <input
            autoFocus
            aria-label="New subtask name"
            placeholder="Write a subtask name"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submit();
              } else if (e.key === 'Escape') {
                e.stopPropagation();
                setAdding(false);
              }
            }}
            onBlur={() => {
              submit();
              setAdding(false);
            }}
            className="min-w-0 flex-1 rounded border border-brand-blue px-1 py-0.5 text-sm focus:outline-none"
          />
        </div>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="btn btn-sm btn-ghost -ml-2 mt-1.5">
          <Plus className="h-4 w-4" /> Add subtask
        </button>
      )}
    </section>
  );
}

function ActivityFeed({ feed, users, me }: { feed: Story[]; users: Record<Gid, User>; me: Gid }) {
  const [mode, setMode] = useState<'all' | 'comments'>('all');
  const shown = mode === 'all' ? feed : feed.filter((s) => s.type === 'comment');
  return (
    <section aria-label="Activity" className="border-t border-line bg-canvas-subtle px-6 pb-6 pt-4">
      <div className="mb-3 flex gap-4 text-sm">
        {(['all', 'comments'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={cn('pb-1', mode === m ? 'border-b-2 border-ink font-medium text-ink' : 'text-ink-muted hover:text-ink')}
          >
            {m === 'all' ? 'All activity' : 'Comments'}
          </button>
        ))}
      </div>
      <ol className="space-y-3" data-testid="activity-feed">
        {shown.map((s) => {
          const u = users[s.created_by];
          const name = s.created_by === me ? 'You' : (u?.name ?? 'Someone');
          if (s.type === 'comment')
            return (
              <li key={s.gid} className="flex gap-3">
                <Avatar user={u} size="md" />
                <div className="min-w-0 flex-1 rounded-lg bg-white px-3 py-2 shadow-card">
                  <div className="text-sm">
                    <span className="font-medium">{u?.name ?? 'Someone'}</span>
                    <span className="ml-2 text-xs text-ink-muted">{timeAgo(s.created_at)}</span>
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-ink-2">{s.text}</p>
                </div>
              </li>
            );
          return (
            <li key={s.gid} className="flex items-center gap-3 pl-1 text-xs text-ink-muted">
              <Avatar user={u} size="xs" />
              <span>
                <span className="font-medium text-ink-2">{name}</span> {storyText(s.text, users[me]?.name ?? '')} ·{' '}
                {timeAgo(s.created_at)}
              </span>
            </li>
          );
        })}
        {shown.length === 0 && <li className="text-xs text-ink-muted">No comments yet.</li>}
      </ol>
    </section>
  );
}

function CommentComposer({ task }: { task: Task }) {
  const me = useStore((s) => s.users[s.me]);
  const addComment = useStore((s) => s.addComment);
  const toggleFollow = useStore((s) => s.toggleFollow);
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const submit = () => {
    if (!text.trim()) return;
    addComment(task.gid, text);
    setText('');
  };
  const following = task.followers.includes(me.gid);
  return (
    <div className="shrink-0 border-t border-line bg-white px-6 py-3">
      <div className="flex gap-3">
        <Avatar user={me} size="md" />
        <div className={cn('flex-1 rounded-lg border', focused ? 'border-brand-blue' : 'border-line-strong')}>
          <textarea
            aria-label="Add a comment"
            placeholder="Add a comment"
            value={text}
            rows={focused || text ? 3 : 1}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                submit();
              }
            }}
            className="block w-full resize-none rounded-lg px-3 py-2 text-sm focus:outline-none"
          />
          {(focused || text) && (
            <div className="flex justify-end px-2 pb-2">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={!text.trim()}
                onMouseDown={(e) => e.preventDefault()}
                onClick={submit}
              >
                Comment
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="mt-2.5 flex items-center gap-2 pl-10 text-xs text-ink-muted">
        <span>Collaborators</span>
        <AvatarStack gids={task.followers} max={6} size="sm" />
        <PopoverButton
          label="Add collaborator"
          className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-ink-faint hover:border-ink hover:text-ink"
          content={(close) => (
            <UserPickerList
              selected={null}
              allowNone={false}
              onSelect={(g) => {
                if (g && !task.followers.includes(g)) toggleFollow(task.gid, g);
                close();
              }}
            />
          )}
        >
          <Plus className="h-3.5 w-3.5" />
        </PopoverButton>
        <span className="flex-1" />
        <button type="button" onClick={() => toggleFollow(task.gid)} className="flex items-center gap-1 hover:text-ink">
          {following ? <BellOff className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
          {following ? 'Leave task' : 'Join task'}
        </button>
      </div>
    </div>
  );
}
