import { useEffect, useMemo, useState } from 'react';
import { useUi } from '@/store/ui';

const CONFETTI_COLORS = ['#f06a6a', '#f1bd6c', '#5da283', '#4573d2', '#b36bd4', '#4ecbc4'];

/** Original completion animation: a paper plane loops across the screen trailing confetti. */
export function Celebration() {
  const count = useUi((s) => s.celebration);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    if (!count) return;
    setActive(count);
    const t = setTimeout(() => setActive(null), 1800);
    return () => clearTimeout(t);
  }, [count]);

  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: 8 + Math.random() * 30,
        delay: Math.random() * 0.35,
        dx: 80 + Math.random() * 380,
        dy: -(180 + Math.random() * 320),
        rot: Math.random() * 720 - 360,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: i % 3 === 0,
      })),
    // Re-roll confetti for every celebration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [active],
  );

  if (active == null) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" data-testid="celebration" aria-hidden="true">
      <svg className="celebrate-plane absolute bottom-0 left-0" width="72" height="72" viewBox="0 0 64 64">
        <path d="M4 30 L60 6 L44 58 L32 38 Z" fill="#fff" stroke="#e0565a" strokeWidth="3" strokeLinejoin="round" />
        <path d="M32 38 L60 6 L26 34" fill="#fde3e1" stroke="#e0565a" strokeWidth="3" strokeLinejoin="round" />
        <path d="M32 38 L30 50 L38 44" fill="#f06a6a" />
      </svg>
      {pieces.map((p) => (
        <span
          key={p.id}
          className="celebrate-confetti absolute bottom-[12%]"
          style={
            {
              left: `${p.left}%`,
              width: p.round ? 8 : 6,
              height: p.round ? 8 : 12,
              borderRadius: p.round ? 999 : 2,
              backgroundColor: p.color,
              animationDelay: `${p.delay}s`,
              '--dx': `${p.dx}px`,
              '--dy': `${p.dy}px`,
              '--rot': `${p.rot}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
