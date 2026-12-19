import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { Modal } from '@/components/Modal';

export function MessageModal() {
  const open = useUi((s) => s.messageOpen);
  const setOpen = useUi((s) => s.setMessageOpen);
  const toast = useUi((s) => s.toast);
  const projects = useStore((s) => s.projects);
  const postMessage = useStore((s) => s.postMessage);
  const navigate = useNavigate();
  const location = useLocation();
  const [project, setProject] = useState('');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');

  useEffect(() => {
    if (!open) return;
    const m = location.pathname.match(/\/project\/([^/]+)/);
    setProject(m?.[1] ?? Object.keys(projects)[0] ?? '');
    setTitle('');
    setText('');
  }, [open, location.pathname, projects]);

  const submit = () => {
    if (!project || !title.trim()) return;
    postMessage(project, title.trim(), text.trim());
    setOpen(false);
    toast('Message posted');
    navigate(`/0/project/${project}/messages`);
  };

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="New message"
      footer={
        <>
          <button type="button" className="btn" onClick={() => setOpen(false)}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" disabled={!title.trim() || !project} onClick={submit}>
            Post
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-muted">To project</span>
          <select className="input" aria-label="Project" value={project} onChange={(e) => setProject(e.target.value)}>
            {Object.values(projects).map((p) => (
              <option key={p.gid} value={p.gid}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <input
          data-autofocus
          className="input"
          aria-label="Subject"
          placeholder="Subject"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="input min-h-[120px] py-2"
          aria-label="Message"
          placeholder="Write a message to the project"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
    </Modal>
  );
}
