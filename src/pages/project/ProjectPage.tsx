import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  CalendarDays,
  Check,
  ChevronDown,
  FileText,
  GanttChartSquare,
  KanbanSquare,
  LayoutDashboard,
  Link2,
  List,
  MessageSquare,
  Paperclip,
  Star,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { AvatarStack, Avatar } from '@/components/Avatar';
import { ProjectIcon } from '@/components/ProjectIcon';
import { PROJECT_ICONS } from '@/lib/projectIcons';
import { MenuItem, PopoverButton } from '@/components/Popover';
import { Modal } from '@/components/Modal';
import { UserPickerList } from '@/components/Fields';
import { PageSpinner } from '@/components/PageSpinner';
import { COLOR_HEX, STATUS_META } from '@/lib/colors';
import { cn } from '@/lib/cn';
import type { ColorName, Project, ProjectIcon as IconName, ProjectView, StatusColor } from '@/types';

const OverviewView = lazy(() => import('./OverviewView'));
const ListView = lazy(() => import('./ListView'));
const BoardView = lazy(() => import('./BoardView'));
const TimelineView = lazy(() => import('./TimelineView'));
const CalendarView = lazy(() => import('./CalendarView'));
const DashboardView = lazy(() => import('./DashboardView'));
const MessagesView = lazy(() => import('./MessagesView'));
const FilesView = lazy(() => import('./FilesView'));

const TABS: { id: ProjectView; label: string; icon: typeof List }[] = [
  { id: 'overview', label: 'Overview', icon: FileText },
  { id: 'list', label: 'List', icon: List },
  { id: 'board', label: 'Board', icon: KanbanSquare },
  { id: 'timeline', label: 'Timeline', icon: GanttChartSquare },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'files', label: 'Files', icon: Paperclip },
];

export default function ProjectPage() {
  const { projectId = '', view } = useParams();
  const project = useStore((s) => s.projects[projectId]);
  const visitProject = useStore((s) => s.visitProject);

  const gid = project?.gid;
  useEffect(() => {
    if (gid) visitProject(gid);
  }, [gid, visitProject]);

  if (!project) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
        <h1 className="text-xl font-medium">Project not found</h1>
        <p className="text-sm text-ink-muted">It may have been deleted, or the link is wrong.</p>
        <Link to="/0/home" className="btn">
          Go home
        </Link>
      </div>
    );
  }
  if (!view || !TABS.some((t) => t.id === view)) return <Navigate replace to={`/0/project/${project.gid}/${project.default_view}`} />;

  return (
    <div className="flex h-full flex-col">
      <ProjectHeader project={project} view={view as ProjectView} />
      <div className="min-h-0 flex-1 overflow-hidden">
        <Suspense fallback={<PageSpinner />}>
          {view === 'overview' && <OverviewView project={project} />}
          {view === 'list' && <ListView project={project} />}
          {view === 'board' && <BoardView project={project} />}
          {view === 'timeline' && <TimelineView project={project} />}
          {view === 'calendar' && <CalendarView project={project} />}
          {view === 'dashboard' && <DashboardView project={project} />}
          {view === 'messages' && <MessagesView project={project} />}
          {view === 'files' && <FilesView project={project} />}
        </Suspense>
      </div>
    </div>
  );
}

const SWATCHES: ColorName[] = ['coral', 'orange', 'amber', 'yellow', 'lime', 'green', 'teal', 'blue', 'indigo', 'purple', 'pink', 'slate'];

function ProjectHeader({ project, view }: { project: Project; view: ProjectView }) {
  const starred = useStore((s) => s.starred.includes(project.gid));
  const updateProject = useStore((s) => s.updateProject);
  const toggleStar = useStore((s) => s.toggleStar);
  const deleteProject = useStore((s) => s.deleteProject);
  const postStatusUpdate = useStore((s) => s.postStatusUpdate);
  const toast = useUi((s) => s.toast);
  const navigate = useNavigate();
  const [name, setName] = useState(project.name);
  const [shareOpen, setShareOpen] = useState(false);
  useEffect(() => setName(project.name), [project.name]);

  const status = project.current_status;
  const meta = status ? STATUS_META[status.color] : null;

  return (
    <header className="shrink-0 border-b border-line px-6 pt-3">
      <div className="flex items-center gap-2">
        <PopoverButton
          label="Change project color and icon"
          className="rounded-lg hover:ring-2 hover:ring-line"
          content={() => (
            <div className="w-64 px-3 py-1">
              <div className="mb-1.5 text-xs font-medium text-ink-muted">Color</div>
              <div className="grid grid-cols-6 gap-1.5">
                {SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Color ${c}`}
                    onClick={() => updateProject(project.gid, { color: c })}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-white"
                    style={{ backgroundColor: COLOR_HEX[c] }}
                  >
                    {project.color === c && <Check className="h-4 w-4" strokeWidth={3} />}
                  </button>
                ))}
              </div>
              <div className="mb-1.5 mt-3 text-xs font-medium text-ink-muted">Icon</div>
              <div className="grid grid-cols-5 gap-1.5 pb-1">
                {(Object.keys(PROJECT_ICONS) as IconName[]).map((i) => {
                  const I = PROJECT_ICONS[i];
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Icon ${i}`}
                      onClick={() => updateProject(project.gid, { icon: i })}
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-md border text-ink-2 hover:bg-canvas-hover',
                        project.icon === i ? 'border-brand-blue' : 'border-line',
                      )}
                    >
                      <I className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        >
          <ProjectIcon icon={project.icon} color={project.color} size="md" />
        </PopoverButton>
        <span className="relative inline-grid min-w-[80px] max-w-[460px]">
          <span aria-hidden="true" className="invisible col-start-1 row-start-1 whitespace-pre border border-transparent px-1.5 py-0.5 text-xl font-medium">
            {name || ' '}
          </span>
          <input
            aria-label="Project name"
            size={1}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              if (name.trim() && name !== project.name) updateProject(project.gid, { name: name.trim() });
              else setName(project.name);
            }}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className="col-start-1 row-start-1 w-full min-w-0 truncate rounded-md border border-transparent px-1.5 py-0.5 text-xl font-medium hover:border-line-strong focus:border-brand-blue focus:outline-none"
          />
        </span>
        <PopoverButton
          label="Project actions"
          className="icon-btn"
          content={(close) => (
            <div className="w-56">
              <MenuItem
                icon={<Link2 className="h-4 w-4" />}
                onClick={() => {
                  close();
                  void navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
                  toast('Project link copied');
                }}
              >
                Copy project link
              </MenuItem>
              <MenuItem
                icon={<Archive className="h-4 w-4" />}
                onClick={() => {
                  close();
                  updateProject(project.gid, { archived: !project.archived });
                  toast(project.archived ? 'Project restored' : 'Project archived');
                }}
              >
                {project.archived ? 'Unarchive project' : 'Archive project'}
              </MenuItem>
              <div className="menu-sep" />
              <MenuItem
                danger
                icon={<Trash2 className="h-4 w-4" />}
                onClick={() => {
                  close();
                  if (window.confirm(`Delete "${project.name}"? Tasks stay in My tasks of their assignees.`)) {
                    deleteProject(project.gid);
                    navigate('/0/home');
                    toast(`Deleted ${project.name}`);
                  }
                }}
              >
                Delete project
              </MenuItem>
            </div>
          )}
        >
          <ChevronDown className="h-4 w-4" />
        </PopoverButton>
        <button
          type="button"
          aria-pressed={starred}
          aria-label={starred ? 'Remove from starred' : 'Add to starred'}
          onClick={() => toggleStar(project.gid)}
          className={cn('icon-btn', starred && 'text-[#f1bd6c] hover:text-[#e0a84f]')}
        >
          <Star className={cn('h-4 w-4', starred && 'fill-current')} />
        </button>
        <PopoverButton
          label={meta ? `Status: ${meta.label}` : 'Set status'}
          className="btn btn-sm ml-1 rounded-full"
          content={(close) => (
            <div className="w-52">
              {(Object.keys(STATUS_META) as StatusColor[]).map((c) => (
                <MenuItem
                  key={c}
                  icon={<span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_META[c].dot }} />}
                  onClick={() => {
                    close();
                    postStatusUpdate(project.gid, { color: c, title: STATUS_META[c].label, text: '' });
                    toast(`Status set to ${STATUS_META[c].label}`, {
                      label: 'Add details',
                      href: `/0/project/${project.gid}/overview`,
                    });
                  }}
                >
                  {STATUS_META[c].label}
                </MenuItem>
              ))}
            </div>
          )}
        >
          {meta ? (
            <>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.dot }} />
              {meta.label}
            </>
          ) : (
            <>
              <span className="h-2 w-2 rounded-full border border-ink-faint" />
              Set status
            </>
          )}
          <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
        </PopoverButton>
        {project.archived && <span className="rounded bg-line-soft px-2 py-0.5 text-xs text-ink-muted">Archived</span>}
        <span className="flex-1" />
        <button type="button" onClick={() => setShareOpen(true)} className="rounded-full" aria-label="Project members">
          <AvatarStack gids={project.members} max={4} size="md" />
        </button>
        <button type="button" className="btn btn-sm btn-primary h-8" onClick={() => setShareOpen(true)}>
          <UserPlus className="h-4 w-4" /> Share
        </button>
      </div>
      <nav aria-label="Project views" className="mt-1 flex gap-5 overflow-x-auto pl-11">
        {TABS.map((t) => (
          <NavLink
            key={t.id}
            to={`/0/project/${project.gid}/${t.id}`}
            className={() => cn('tab shrink-0', view === t.id && 'tab-active')}
            aria-current={view === t.id ? 'page' : undefined}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </NavLink>
        ))}
      </nav>
      <ShareModal project={project} open={shareOpen} onClose={() => setShareOpen(false)} />
    </header>
  );
}

function ShareModal({ project, open, onClose }: { project: Project; open: boolean; onClose: () => void }) {
  const users = useStore((s) => s.users);
  const addProjectMember = useStore((s) => s.addProjectMember);
  const toast = useUi((s) => s.toast);
  return (
    <Modal open={open} onClose={onClose} title={`Share ${project.name}`}>
      <div className="space-y-4">
        <PopoverButton
          label="Add members"
          className="input flex items-center text-left text-ink-faint"
          content={(close) => (
            <UserPickerList
              selected={null}
              allowNone={false}
              placeholder="Add members by name or email"
              onSelect={(g) => {
                if (g) {
                  addProjectMember(project.gid, g);
                  toast(`${users[g]?.name} added to ${project.name}`);
                }
                close();
              }}
            />
          )}
        >
          Add members by name or email
        </PopoverButton>
        <div>
          <h3 className="mb-2 text-xs font-medium text-ink-muted">Members</h3>
          <ul className="space-y-2">
            {project.members.map((m) => (
              <li key={m} className="flex items-center gap-3">
                <Avatar user={users[m]} size="md" />
                <span className="flex-1">
                  <span className="block text-sm">{users[m]?.name}</span>
                  <span className="block text-xs text-ink-muted">{users[m]?.email}</span>
                </span>
                <span className="text-xs text-ink-muted">{m === project.owner ? 'Project owner' : 'Editor'}</span>
              </li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            void navigator.clipboard?.writeText(`${window.location.origin}/0/project/${project.gid}`).catch(() => undefined);
            toast('Project link copied');
          }}
        >
          <Link2 className="h-4 w-4" /> Copy project link
        </button>
      </div>
    </Modal>
  );
}
