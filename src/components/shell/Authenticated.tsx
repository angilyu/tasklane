import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useStore } from '@/store';
import { useUi } from '@/store/ui';
import { api } from '@/lib/api';
import { connectRealtime } from '@/lib/sync';
import { PageSpinner } from '@/components/PageSpinner';

/** Checks the session, opens the realtime connection and waits for the first snapshot. */
export function Authenticated({ children }: { children: ReactNode }) {
  const location = useLocation();
  const ready = useStore((s) => s.ready);
  const toast = useUi((s) => s.toast);
  const [state, setState] = useState<'checking' | 'in' | 'out' | 'setup'>('checking');

  useEffect(() => {
    let cancelled = false;
    api
      .session()
      .then((s) => !cancelled && setState(s.user ? 'in' : s.setupRequired ? 'setup' : 'out'))
      .catch(() => !cancelled && setState('out'));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (state !== 'in') return;
    return connectRealtime(
      (message) => toast(`Your last change was not saved: ${message}`),
      () => setState('out'),
    );
  }, [state, toast]);

  if (state === 'out' || state === 'setup') {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate replace to={`/${state === 'setup' ? 'signup' : 'login'}?next=${next}`} />;
  }
  if (state === 'checking' || !ready) {
    return (
      <div className="h-full bg-white">
        <PageSpinner />
      </div>
    );
  }
  return <>{children}</>;
}
