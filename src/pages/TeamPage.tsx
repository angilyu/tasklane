import { Link, useParams } from 'react-router-dom';
import { Users } from 'lucide-react';
import { useStore } from '@/store';
import { Avatar } from '@/components/Avatar';
import { ProjectIcon } from '@/components/ProjectIcon';

export default function TeamPage() {
  const { teamId = '' } = useParams();
  const team = useStore((s) => s.teams[teamId]);
  const users = useStore((s) => s.users);
  const projects = useStore((s) => s.projects);
  if (!team) return <div className="p-10 text-center text-ink-muted">Team not found.</div>;
  const teamProjects = Object.values(projects).filter((p) => p.team === team.gid);
  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-6">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#edf3ff] text-brand-blue">
          <Users className="h-4 w-4" />
        </span>
        <h1 className="text-xl font-medium">{team.name}</h1>
      </header>
      <div className="scroll-thin flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto grid max-w-[1100px] grid-cols-3 gap-6">
          <section className="card col-span-2 p-5">
            <h2 className="mb-1 text-lg font-medium">About us</h2>
            <p className="text-sm text-ink-2">{team.description}</p>
            <h2 className="mb-3 mt-6 text-lg font-medium">Projects</h2>
            <ul className="grid grid-cols-2 gap-2">
              {teamProjects.map((p) => (
                <li key={p.gid}>
                  <Link to={`/0/project/${p.gid}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-canvas-subtle">
                    <ProjectIcon icon={p.icon} color={p.color} size="md" />
                    <span className="text-sm font-medium">{p.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 text-lg font-medium">Members</h2>
            <ul className="space-y-3">
              {team.members.map((m) => (
                <li key={m} className="flex items-center gap-3">
                  <Avatar user={users[m]} size="md" />
                  <span>
                    <span className="block text-sm">{users[m]?.name}</span>
                    <span className="block text-xs text-ink-muted">{users[m]?.title}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
