import { useState } from 'react';
import { format } from 'date-fns';
import { Plus, Target } from 'lucide-react';
import { useStore } from '@/store';
import { Avatar } from '@/components/Avatar';
import { Modal } from '@/components/Modal';
import { STATUS_META } from '@/lib/colors';
import { parseDateOnly, relativeDate } from '@/lib/dates';
import type { StatusColor } from '@/types';

export default function GoalsPage() {
  const goals = useStore((s) => s.goals);
  const users = useStore((s) => s.users);
  const teams = useStore((s) => s.teams);
  const me = useStore((s) => s.me);
  const addGoal = useStore((s) => s.addGoal);
  const updateGoal = useStore((s) => s.updateGoal);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const avg = goals.length ? Math.round(goals.reduce((n, g) => n + g.progress, 0) / goals.length) : 0;

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center border-b border-line px-6">
        <h1 className="text-xl font-medium">Goals</h1>
        <span className="flex-1" />
        <button type="button" className="btn btn-sm btn-primary h-8" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Add goal
        </button>
      </header>
      <div className="scroll-thin flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-[1000px]">
          <div className="card mb-6 flex items-center gap-5 p-5">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-coral-50 text-coral-600">
              <Target className="h-6 w-6" />
            </span>
            <div className="flex-1">
              <div className="text-sm text-ink-muted">Tasklane Demo mission</div>
              <div className="text-lg font-medium">Help every team ship their best work, on time.</div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-semibold tabular-nums">{avg}%</div>
              <div className="text-xs text-ink-muted">average progress</div>
            </div>
          </div>
          <ul className="card divide-y divide-line-soft">
            {goals.map((g) => {
              const meta = STATUS_META[g.status];
              return (
                <li key={g.gid} className="flex items-center gap-4 px-5 py-4">
                  <Target className="h-5 w-5 shrink-0 text-ink-muted" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{g.name}</div>
                    <div className="mt-0.5 text-xs text-ink-muted">
                      {g.team ? teams[g.team]?.name : 'Workspace'} · {g.due_on ? `Due ${format(parseDateOnly(g.due_on), 'MMM d')}` : 'No due date'}
                    </div>
                  </div>
                  <select
                    aria-label={`Status of ${g.name}`}
                    value={g.status}
                    onChange={(e) => updateGoal(g.gid, { status: e.target.value as StatusColor })}
                    className="rounded-full border border-line-strong bg-white px-2 py-0.5 text-xs"
                    style={{ color: meta.dot }}
                  >
                    {(Object.keys(STATUS_META) as StatusColor[]).map((c) => (
                      <option key={c} value={c}>
                        {STATUS_META[c].label}
                      </option>
                    ))}
                  </select>
                  <div className="flex w-48 items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={g.progress}
                      aria-label={`Progress of ${g.name}`}
                      onChange={(e) => updateGoal(g.gid, { progress: Number(e.target.value) })}
                      className="flex-1 accent-[#58a182]"
                    />
                    <span className="w-9 text-right text-xs tabular-nums text-ink-muted">{g.progress}%</span>
                  </div>
                  <Avatar user={users[g.owner]} size="sm" />
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add goal"
        footer={
          <>
            <button type="button" className="btn" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!name.trim()}
              onClick={() => {
                addGoal({ name: name.trim(), owner: me, due_on: relativeDate(90), progress: 0, status: 'green', team: null, projects: [] });
                setName('');
                setOpen(false);
              }}
            >
              Save goal
            </button>
          </>
        }
      >
        <input data-autofocus className="input" aria-label="Goal title" placeholder="e.g. Increase NPS to 60" value={name} onChange={(e) => setName(e.target.value)} />
      </Modal>
    </div>
  );
}
