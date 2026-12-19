import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { ExternalLink, Link2, Plus, UserPlus } from 'lucide-react';
import { useStore } from '@/store';
import { Avatar } from '@/components/Avatar';
import { PopoverButton } from '@/components/Popover';
import { UserPickerList } from '@/components/Fields';
import { STATUS_META } from '@/lib/colors';
import { timeAgo } from '@/lib/dates';
import { projectTasks } from '@/lib/selectors';
import { cn } from '@/lib/cn';
import type { Project, StatusColor } from '@/types';

export default function OverviewView({ project }: { project: Project }) {
  const users = useStore((s) => s.users);
  const tasks = useStore((s) => s.tasks);
  const updateProject = useStore((s) => s.updateProject);
  const addProjectMember = useStore((s) => s.addProjectMember);
  const addResource = useStore((s) => s.addResource);
  const [notes, setNotes] = useState(project.notes);
  const [addingLink, setAddingLink] = useState(false);
  const all = projectTasks({ tasks }, project.gid);
  const done = all.filter((t) => t.completed).length;

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto flex max-w-[1100px] gap-10 px-8 py-8">
        <div className="min-w-0 flex-1 space-y-8">
          <section aria-labelledby="desc-h">
            <h2 id="desc-h" className="mb-2 text-xl font-medium">
              Project overview
            </h2>
            <textarea
              aria-label="Project description"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={() => notes !== project.notes && updateProject(project.gid, { notes })}
              placeholder="What's this project about?"
              className="-mx-2 min-h-[96px] w-[calc(100%+16px)] resize-y rounded-md border border-transparent px-2 py-1.5 text-sm leading-relaxed hover:border-line-strong focus:border-brand-blue focus:outline-none"
            />
          </section>

          <section aria-labelledby="roles-h">
            <h2 id="roles-h" className="mb-3 text-lg font-medium">
              Project roles
            </h2>
            <div className="flex flex-wrap gap-3">
              <PopoverButton
                label="Add member"
                className="flex h-14 items-center gap-3 rounded-lg border border-dashed border-line-strong px-4 text-sm text-ink-muted hover:bg-canvas-subtle"
                content={(close) => (
                  <UserPickerList
                    selected={null}
                    allowNone={false}
                    onSelect={(g) => {
                      if (g) addProjectMember(project.gid, g);
                      close();
                    }}
                  />
                )}
              >
                <UserPlus className="h-5 w-5" /> Add member
              </PopoverButton>
              {project.members.map((m) => (
                <div key={m} className="flex h-14 items-center gap-3 rounded-lg px-2 hover:bg-canvas-subtle">
                  <Avatar user={users[m]} size="lg" />
                  <div>
                    <div className="text-sm font-medium">{users[m]?.name}</div>
                    <div className="text-xs text-ink-muted">{m === project.owner ? 'Project owner' : (users[m]?.title ?? 'Member')}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="res-h">
            <h2 id="res-h" className="mb-3 text-lg font-medium">
              Key resources
            </h2>
            <div className="flex flex-wrap gap-3">
              {project.resources.map((r) => (
                <a
                  key={r.gid}
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-56 items-center gap-3 rounded-lg border border-line p-3 text-sm hover:shadow-card"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#edf3ff] text-brand-blue">
                    <Link2 className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{r.title}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-ink-faint" />
                </a>
              ))}
              {addingLink ? (
                <form
                  className="flex w-full max-w-md gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    const title = String(f.get('title') ?? '').trim();
                    const url = String(f.get('url') ?? '').trim();
                    if (title && url) addResource(project.gid, title, url);
                    setAddingLink(false);
                  }}
                >
                  <input name="title" autoFocus className="input" placeholder="Title" aria-label="Link title" />
                  <input name="url" className="input" placeholder="https://" aria-label="Link URL" />
                  <button type="submit" className="btn btn-primary">
                    Add
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingLink(true)}
                  className="flex w-56 items-center gap-3 rounded-lg border border-dashed border-line-strong p-3 text-sm text-ink-muted hover:bg-canvas-subtle"
                >
                  <Plus className="h-4 w-4" /> Add links to key resources
                </button>
              )}
            </div>
          </section>

          <section aria-labelledby="progress-h">
            <h2 id="progress-h" className="mb-3 text-lg font-medium">
              Progress
            </h2>
            <div className="flex items-center gap-3">
              <div className="h-2 flex-1 rounded-full bg-line-soft">
                <div className="h-2 rounded-full bg-brand-green" style={{ width: `${all.length ? (done / all.length) * 100 : 0}%` }} />
              </div>
              <span className="text-sm text-ink-muted">
                {done} of {all.length} tasks complete
              </span>
            </div>
          </section>
        </div>

        <StatusColumn project={project} />
      </div>
    </div>
  );
}

function StatusColumn({ project }: { project: Project }) {
  const users = useStore((s) => s.users);
  const postStatusUpdate = useStore((s) => s.postStatusUpdate);
  const [composing, setComposing] = useState(false);
  const [color, setColor] = useState<StatusColor>('green');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');

  return (
    <aside className="w-[340px] shrink-0" aria-label="Status updates">
      <div className="card p-4">
        <div className="mb-2 text-xs font-medium text-ink-muted">What's the status?</div>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Project status">
          {(Object.keys(STATUS_META) as StatusColor[]).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={(composing ? color : project.current_status?.color) === c}
              onClick={() => {
                setColor(c);
                setComposing(true);
              }}
              className={cn(
                'flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium',
                (composing ? color : project.current_status?.color) === c ? 'border-ink bg-canvas-subtle' : 'border-line-strong hover:bg-canvas-subtle',
              )}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_META[c].dot }} />
              {STATUS_META[c].label}
            </button>
          ))}
        </div>
        {composing && (
          <form
            className="mt-3 space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              postStatusUpdate(project.gid, { color, title: title.trim() || STATUS_META[color].label, text: text.trim() });
              setComposing(false);
              setTitle('');
              setText('');
            }}
          >
            <input className="input" aria-label="Status title" placeholder="Summary" value={title} onChange={(e) => setTitle(e.target.value)} />
            <textarea
              className="input min-h-[80px] py-2"
              aria-label="Status details"
              placeholder="What happened, what's next?"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-sm" onClick={() => setComposing(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-sm btn-primary">
                Post update
              </button>
            </div>
          </form>
        )}
      </div>

      <ol className="mt-5 space-y-4 border-l-2 border-line pl-4">
        {project.status_updates.map((u) => {
          const meta = STATUS_META[u.color];
          return (
            <li key={u.gid} className="relative">
              <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full ring-4 ring-white" style={{ backgroundColor: meta.dot }} />
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold" style={{ color: meta.dot }}>
                  {meta.label}
                </span>
                <span className="text-ink-muted">{timeAgo(u.created_at)}</span>
              </div>
              <div className="mt-0.5 text-sm font-medium">{u.title}</div>
              {u.text && <p className="mt-0.5 text-sm text-ink-2">{u.text}</p>}
              <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                <Avatar user={users[u.author]} size="xs" /> {users[u.author]?.name} · {format(parseISO(u.created_at), 'MMM d')}
              </div>
            </li>
          );
        })}
        <li className="relative text-xs text-ink-muted">
          <span className="absolute -left-[23px] top-0.5 h-3 w-3 rounded-full bg-line-strong ring-4 ring-white" />
          Project created {format(parseISO(project.created_at), 'MMM d')}
        </li>
      </ol>
    </aside>
  );
}
