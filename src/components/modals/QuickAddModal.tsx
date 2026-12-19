import { useEffect, useState } from 'react';
import { CalendarDays, UserRound } from 'lucide-react';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { Modal } from '@/components/Modal';
import { Popover } from '@/components/Popover';
import { UserPickerList } from '@/components/Fields';
import { DatePickerPanel } from '@/components/DatePicker';
import { Avatar } from '@/components/Avatar';
import { formatDue } from '@/lib/dates';
import { taskUrl } from '@/hooks/useTaskPane';
import type { DateOnly, Gid } from '@/types';

export function QuickAddModal() {
  const defaults = useUi((s) => s.quickAdd);
  const close = useUi((s) => s.closeQuickAdd);
  const toast = useUi((s) => s.toast);
  const me = useStore((s) => s.me);
  const users = useStore((s) => s.users);
  const projects = useStore((s) => s.projects);
  const createTask = useStore((s) => s.createTask);

  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [assignee, setAssignee] = useState<Gid | null>(me);
  const [project, setProject] = useState<Gid | ''>('');
  const [due, setDue] = useState<DateOnly | null>(null);
  const [start, setStart] = useState<DateOnly | null>(null);
  const [userAnchor, setUserAnchor] = useState<HTMLButtonElement | null>(null);
  const [dateAnchor, setDateAnchor] = useState<HTMLButtonElement | null>(null);
  const [picker, setPicker] = useState<'user' | 'date' | null>(null);

  useEffect(() => {
    if (!defaults) return;
    setName('');
    setNotes('');
    setAssignee(defaults.assignee !== undefined ? defaults.assignee : me);
    setProject(defaults.project ?? '');
    setDue(defaults.due_on ?? null);
    setStart(null);
  }, [defaults, me]);

  const submit = () => {
    if (!name.trim()) return;
    const gid = createTask({
      name: name.trim(),
      notes,
      assignee,
      project: project || null,
      section: defaults?.section ?? null,
      due_on: due,
      start_on: start,
    });
    close();
    const created = useStore.getState().tasks[gid];
    toast(`Task created: ${name.trim()}`, { label: 'View task', href: taskUrl(gid, created) });
  };

  const activeProjects = Object.values(projects).filter((p) => !p.archived);
  const who = assignee ? users[assignee] : null;

  return (
    <Modal
      open={!!defaults}
      onClose={close}
      title="New task"
      width="max-w-xl"
      footer={
        <>
          <button type="button" className="btn" onClick={close}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" disabled={!name.trim()} onClick={submit}>
            Create task
          </button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="space-y-4"
      >
        <input
          data-autofocus
          aria-label="Task name"
          className="w-full border-0 text-xl font-medium placeholder:text-ink-faint focus:outline-none"
          placeholder="Write a task name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') submit();
          }}
        />
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ink-muted">For</span>
          <button
            type="button"
            ref={setUserAnchor}
            aria-label="Assignee"
            className="btn btn-sm"
            onClick={() => setPicker(picker === 'user' ? null : 'user')}
          >
            {who ? <Avatar user={who} size="xs" /> : <UserRound className="h-3.5 w-3.5" />}
            {who ? (who.gid === me ? 'Me' : who.name) : 'No assignee'}
          </button>
          <span className="text-ink-muted">in</span>
          <select
            aria-label="Project"
            className="input h-7 w-auto py-0 text-xs"
            value={project}
            onChange={(e) => setProject(e.target.value)}
          >
            <option value="">My tasks only</option>
            {activeProjects.map((p) => (
              <option key={p.gid} value={p.gid}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            ref={setDateAnchor}
            aria-label="Due date"
            className="btn btn-sm"
            onClick={() => setPicker(picker === 'date' ? null : 'date')}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            {due ? formatDue(due, start) : 'Due date'}
          </button>
        </div>
        <textarea
          aria-label="Description"
          className="input min-h-[96px] resize-y py-2"
          placeholder="Add a description"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <button type="submit" hidden />
      </form>
      <Popover anchor={userAnchor} open={picker === 'user'} onClose={() => setPicker(null)} label="Choose assignee">
        <UserPickerList
          selected={assignee}
          onSelect={(g) => {
            setAssignee(g);
            setPicker(null);
          }}
        />
      </Popover>
      <Popover anchor={dateAnchor} open={picker === 'date'} onClose={() => setPicker(null)} label="Choose due date">
        <DatePickerPanel
          start={start}
          due={due}
          onChange={(n) => {
            setStart(n.start_on);
            setDue(n.due_on);
          }}
          onDone={() => setPicker(null)}
        />
      </Popover>
    </Modal>
  );
}
