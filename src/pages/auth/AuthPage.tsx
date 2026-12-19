import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogoMark } from '@/components/Logo';
import { api } from '@/lib/api';

/** Sign in, or create an account (the first account, or one from an invite link). */
export default function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const invite = params.get('invite') ?? '';
  const next = params.get('next') ?? '/0/home';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<{ setupRequired: boolean; workspaceName: string; inviteValid?: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const s = await api.session().catch(() => null);
      if (cancelled) return;
      if (s?.user) {
        navigate(next, { replace: true });
        return;
      }
      let inviteValid: boolean | undefined;
      if (invite) {
        const r = await api.checkInvite(invite).catch(() => ({ valid: false, email: null }));
        inviteValid = r.valid;
        if (r.email) setEmail(r.email);
      }
      if (!cancelled) setInfo({ setupRequired: !!s?.setupRequired, workspaceName: s?.workspaceName ?? 'Tasklane', inviteValid });
    })();
    return () => {
      cancelled = true;
    };
  }, [invite, navigate, next]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') await api.login(email, password);
      else await api.signup({ name, email, password, invite: invite || undefined });
      window.location.assign(next.startsWith('/') ? next : '/0/home');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setBusy(false);
    }
  };

  const signupBlocked = mode === 'signup' && info && !info.setupRequired && !info.inviteValid;
  const title =
    mode === 'login'
      ? `Sign in to ${info?.workspaceName ?? 'Tasklane'}`
      : info?.setupRequired
        ? 'Set up your Tasklane workspace'
        : `Join ${info?.workspaceName ?? 'Tasklane'}`;

  return (
    <main className="flex min-h-full items-center justify-center bg-gradient-to-br from-[#fff1ee] via-white to-[#fde7f1] px-4 py-12">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <LogoMark size={44} />
          <h1 className="text-2xl font-medium tracking-tight">{title}</h1>
          {mode === 'signup' && info?.setupRequired && (
            <p className="text-sm text-ink-muted">You're the first person here, so your account will own the workspace.</p>
          )}
        </div>
        <div className="card p-6 shadow-pop">
          {!info ? (
            <div className="flex justify-center py-8" role="status" aria-label="Loading">
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-coral-500" />
            </div>
          ) : signupBlocked ? (
            <div className="space-y-3 text-sm text-ink-2">
              <p>{invite ? 'This invite link is invalid or has expired.' : 'You need an invite link to join this workspace.'}</p>
              <p>Ask a teammate to invite you from the Tasklane account menu.</p>
              <Link to="/login" className="btn w-full justify-center">
                Back to sign in
              </Link>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={submit}>
              {mode === 'signup' && (
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-ink-muted">Full name</span>
                  <input className="input" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
                </label>
              )}
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-muted">Email address</span>
                <input
                  className="input"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-muted">Password</span>
                <input
                  className="input"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  minLength={mode === 'signup' ? 8 : undefined}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {mode === 'signup' && <span className="mt-1 block text-xs text-ink-faint">At least 8 characters</span>}
              </label>
              {error && (
                <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              )}
              <button type="submit" disabled={busy} className="btn btn-coral h-10 w-full justify-center text-base">
                {mode === 'login' ? 'Sign in' : info.setupRequired ? 'Create workspace' : 'Create account'}
              </button>
            </form>
          )}
        </div>
        {info && (
          <p className="mt-4 text-center text-sm text-ink-muted">
            {mode === 'login' ? (
              info.setupRequired ? (
                <Link className="font-medium text-brand-blue hover:underline" to="/signup">
                  Set up this workspace
                </Link>
              ) : (
                'New here? Ask a teammate for an invite link.'
              )
            ) : (
              <>
                Already have an account?{' '}
                <Link className="font-medium text-brand-blue hover:underline" to="/login">
                  Sign in
                </Link>
              </>
            )}
          </p>
        )}
      </div>
    </main>
  );
}
