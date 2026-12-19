import { useEffect, useState } from 'react';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { Modal } from '@/components/Modal';

export function InviteModal() {
  const open = useUi((s) => s.inviteOpen);
  const setOpen = useUi((s) => s.setInviteOpen);
  const toast = useUi((s) => s.toast);
  const inviteUser = useStore((s) => s.inviteUser);
  const projects = useStore((s) => s.projects);
  const addProjectMember = useStore((s) => s.addProjectMember);
  const [emails, setEmails] = useState('');
  const [project, setProject] = useState('');

  useEffect(() => {
    if (open) {
      setEmails('');
      setProject('');
    }
  }, [open]);

  const list = emails
    .split(/[\s,;]+/)
    .map((e) => e.trim())
    .filter((e) => /.+@.+\..+/.test(e));

  const submit = () => {
    if (!list.length) return;
    for (const e of list) {
      const gid = inviteUser(e);
      if (project) addProjectMember(project, gid);
    }
    setOpen(false);
    toast(list.length === 1 ? `Invited ${list[0]}` : `Invited ${list.length} people`);
  };

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Invite people to Tasklane Demo"
      footer={
        <>
          <button type="button" className="btn" onClick={() => setOpen(false)}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" disabled={!list.length} onClick={submit}>
            Send invite
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-muted">Email addresses</span>
          <textarea
            data-autofocus
            aria-label="Email addresses"
            className="input min-h-[80px] py-2"
            placeholder="name@company.com, another@company.com"
            value={emails}
            onChange={(e) => setEmails(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-muted">Add to project (optional)</span>
          <select className="input" aria-label="Add to project" value={project} onChange={(e) => setProject(e.target.value)}>
            <option value="">None</option>
            {Object.values(projects).map((p) => (
              <option key={p.gid} value={p.gid}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-ink-muted">This is a demo: invitations add people to the local workspace only.</p>
      </div>
    </Modal>
  );
}
