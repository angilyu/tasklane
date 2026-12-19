import { NavLink, useNavigate } from 'react-router-dom';
import { useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ChevronDown,
  Folder,
  Home,
  Plus,
  Target,
  UserPlus,
  Users,
} from 'lucide-react';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { ColorChip } from '@/components/ProjectIcon';
import { unreadCount } from '@/lib/selectors';
import { cn } from '@/lib/cn';
import { LogoMark } from '@/components/Logo';

function Item({
  to,
  icon,
  children,
  badge,
}: {
  to: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'flex h-8 items-center gap-2.5 rounded-md px-2.5 text-sm text-side-text transition-colors hover:bg-side-hover',
          isActive && 'bg-side-active',
        )
      }
    >
      <span className="flex h-4 w-4 items-center justify-center text-side-muted">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {badge}
    </NavLink>
  );
}

function Group({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mt-4">
      <div className="group/g flex h-8 items-center justify-between px-2.5">
        <button
          type="button"
          className="flex items-center gap-1 text-sm font-medium text-side-text"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {title}
          <ChevronDown className={cn('h-3.5 w-3.5 text-side-muted transition-transform', !open && '-rotate-90')} />
        </button>
        {action}
      </div>
      {open && <div className="space-y-px">{children}</div>}
    </div>
  );
}

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const projects = useStore((s) => s.projects);
  const teams = useStore((s) => s.teams);
  const starred = useStore((s) => s.starred);
  const stories = useStore((s) => s.stories);
  const tasks = useStore((s) => s.tasks);
  const me = useStore((s) => s.me);
  const inbox = useStore((s) => s.inbox);
  const workspaceName = useStore((s) => s.workspace.name);
  const ui = useUi();
  const navigate = useNavigate();

  const unread = useMemo(() => unreadCount({ stories, tasks, me, inbox }), [stories, tasks, me, inbox]);
  const projectList = useMemo(
    () =>
      Object.values(projects)
        .filter((p) => !p.archived)
        .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    [projects],
  );
  const starredList = starred.map((g) => projects[g]).filter(Boolean);

  if (collapsed) return null;

  return (
    <nav aria-label="Sidebar" className="scroll-thin flex w-60 shrink-0 flex-col overflow-y-auto bg-side px-2 pb-3 pt-1">
      <div className="space-y-px">
        <Item to="/0/home" icon={<Home className="h-4 w-4" />}>
          Home
        </Item>
        <Item to="/0/my-tasks/list" icon={<CheckCircle2 className="h-4 w-4" />}>
          My tasks
        </Item>
        <Item
          to="/0/inbox"
          icon={<Bell className="h-4 w-4" />}
          badge={
            unread > 0 ? (
              <span
                aria-label={`${unread} unread`}
                className="min-w-[18px] rounded-full bg-coral-500 px-1.5 text-center text-2xs font-semibold text-white"
              >
                {unread}
              </span>
            ) : null
          }
        >
          Inbox
        </Item>
      </div>

      <Group title="Insights">
        <Item to="/0/reporting" icon={<BarChart3 className="h-4 w-4" />}>
          Reporting
        </Item>
        <Item to="/0/portfolios" icon={<Folder className="h-4 w-4" />}>
          Portfolios
        </Item>
        <Item to="/0/goals" icon={<Target className="h-4 w-4" />}>
          Goals
        </Item>
      </Group>

      {starredList.length > 0 && (
        <Group title="Starred">
          {starredList.map((p) => (
            <Item key={p.gid} to={`/0/project/${p.gid}`} icon={<ColorChip color={p.color} />}>
              {p.name}
            </Item>
          ))}
        </Group>
      )}

      <Group
        title="Projects"
        action={
          <button
            type="button"
            aria-label="Create project"
            onClick={() => ui.setCreateProjectOpen(true)}
            className="flex h-6 w-6 items-center justify-center rounded-md text-side-muted hover:bg-side-hover hover:text-side-text"
          >
            <Plus className="h-4 w-4" />
          </button>
        }
      >
        {projectList.map((p) => (
          <Item key={p.gid} to={`/0/project/${p.gid}`} icon={<ColorChip color={p.color} />}>
            {p.name}
          </Item>
        ))}
      </Group>

      <Group title="Teams">
        {Object.values(teams).map((t) => (
          <Item key={t.gid} to={`/0/team/${t.gid}`} icon={<Users className="h-4 w-4" />}>
            {t.name}
          </Item>
        ))}
      </Group>

      <div className="mt-auto space-y-2 pt-6">
        <button
          type="button"
          onClick={() => ui.setInviteOpen(true)}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-md border border-side-line text-sm text-side-text hover:bg-side-hover"
        >
          <UserPlus className="h-4 w-4" /> Invite teammates
        </button>
        <button
          type="button"
          onClick={() => navigate('/0/home')}
          className="flex w-full items-center justify-center gap-2 py-1 text-xs text-side-muted hover:text-side-text"
        >
          <LogoMark size={16} /> {workspaceName}
        </button>
      </div>
    </nav>
  );
}
