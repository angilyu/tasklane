import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useUi } from '@/store/ui';

export function Toasts() {
  const toasts = useUi((s) => s.toasts);
  const dismiss = useUi((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed bottom-6 left-6 z-[70] flex flex-col gap-2" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex min-w-[280px] max-w-md animate-pop-in items-center gap-3 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-pop"
        >
          <span className="flex-1">{t.text}</span>
          {t.action && (
            <Link to={t.action.href} className="font-medium text-[#9ec0ff] hover:underline" onClick={() => dismiss(t.id)}>
              {t.action.label}
            </Link>
          )}
          <button type="button" aria-label="Dismiss" className="text-white/60 hover:text-white" onClick={() => dismiss(t.id)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
