import { useId } from 'react';

/** Tasklane mark: three "lanes" of decreasing length and a completed dot. */
export function LogoMark({ size = 24 }: { size?: number }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8a7a" />
          <stop offset="1" stopColor="#e8487a" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill={`url(#${id})`} />
      <rect x="7" y="8" width="18" height="4" rx="2" fill="#fff" />
      <rect x="7" y="14" width="12" height="4" rx="2" fill="#fff" opacity=".85" />
      <rect x="7" y="20" width="7" height="4" rx="2" fill="#fff" opacity=".7" />
      <circle cx="23" cy="22" r="3" fill="#fff" />
    </svg>
  );
}

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={22} />
      <span className={`text-[17px] font-semibold tracking-tight ${dark ? 'text-white' : 'text-ink'}`}>tasklane</span>
    </span>
  );
}
