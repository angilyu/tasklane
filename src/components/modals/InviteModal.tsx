import { useEffect, useState } from 'react';
import { Check, Copy, Link2 } from 'lucide-react';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { Modal } from '@/components/Modal';
import { api } from '@/lib/api';

export function InviteModal() {
  const open = useUi((s) => s.inviteOpen);
  const setOpen = useUi((s) => s.setInviteOpen);
  const toast = useUi((s) => s.toast);
  const workspaceName = useStore((s) => s.workspace.name);
  const [email, setEmail] = useState('');
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setEmail('');
      setLink(null);
      setError('');
      setCopied(false);
    }
  }, [open]);

  const create = async () => {
    setBusy(true);
    setError('');
    try {
      setLink(await api.invite(email.trim()));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the invite');
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      toast('Invite link copied');
    } catch {
      setError('Copy failed. Select the link and copy it manually.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title={`Invite people to ${workspaceName}`}
      footer={
        link ? (
          <button type="button" className="btn btn-primary" onClick={() => setOpen(false)}>
            Done
          </button>
        ) : (
          <>
            <button type="button" className="btn" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={create}>
              Create invite link
            </button>
          </>
        )
      }
    >
      {link ? (
        <div className="space-y-3">
          <p className="text-sm text-ink-2">
            Send this link to {email.trim() || 'your teammate'}. It works once and expires on{' '}
            {new Date(link.expiresAt).toLocaleDateString()}.
          </p>
          <div className="flex gap-2">
            <input readOnly aria-label="Invite link" className="input font-mono text-xs" value={link.url} onFocus={(e) => e.target.select()} />
            <button type="button" className="btn shrink-0" onClick={copy}>
              {copied ? <Check className="h-4 w-4 text-brand-green" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-ink-muted">Teammate's email (optional)</span>
            <input
              data-autofocus
              type="email"
              aria-label="Teammate's email"
              className="input"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <p className="flex items-start gap-2 text-xs text-ink-muted">
            <Link2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Tasklane creates a one-time sign-up link for you to share. If you enter an email, only that address can use it.
          </p>
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
        </form>
      )}
    </Modal>
  );
}
