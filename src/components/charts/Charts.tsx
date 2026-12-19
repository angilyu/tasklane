import { COLOR_HEX } from '@/lib/colors';
import type { ColorName } from '@/types';

export interface Datum {
  label: string;
  value: number;
  color?: ColorName;
}

export function BarChart({ data, height = 200, label }: { data: Datum[]; height?: number; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure aria-label={label} className="w-full">
      <div className="relative flex items-end justify-around gap-3 border-b border-line px-2" style={{ height }}>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <span key={f} className="pointer-events-none absolute inset-x-0 border-t border-line-soft" style={{ bottom: f * (height - 20) }} />
        ))}
        {data.map((d) => (
          <div key={d.label} className="relative z-[1] flex h-full max-w-[64px] flex-1 flex-col items-center justify-end">
            <span className="mb-1 text-xs tabular-nums text-ink-2">{d.value}</span>
            <span
              className="w-full rounded-t-md"
              style={{ height: `${(d.value / max) * (height - 20)}px`, backgroundColor: COLOR_HEX[d.color ?? 'blue'] }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-around gap-3 px-2 pt-1.5">
        {data.map((d) => (
          <span key={d.label} className="max-w-[64px] flex-1 truncate text-center text-2xs text-ink-muted" title={d.label}>
            {d.label}
          </span>
        ))}
      </div>
    </figure>
  );
}

export function HBarChart({ data, label }: { data: Datum[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure aria-label={label} className="space-y-2">
      {data.map((d) => (
        <div key={d.label} className="flex items-center gap-3 text-xs">
          <span className="w-28 shrink-0 truncate text-ink-2">{d.label}</span>
          <span className="h-5 flex-1 rounded bg-canvas-subtle">
            <span
              className="block h-5 rounded"
              style={{ width: `${(d.value / max) * 100}%`, backgroundColor: COLOR_HEX[d.color ?? 'indigo'] }}
            />
          </span>
          <span className="w-6 text-right tabular-nums text-ink-muted">{d.value}</span>
        </div>
      ))}
    </figure>
  );
}

export function Donut({ data, label, size = 168 }: { data: Datum[]; label: string; size?: number }) {
  const total = data.reduce((n, d) => n + d.value, 0);
  const r = size / 2 - 14;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <figure aria-label={label} className="flex items-center gap-6">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1efee" strokeWidth={22} />
        {total > 0 &&
          data.map((d) => {
            const len = (d.value / total) * c;
            const el = (
              <circle
                key={d.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={COLOR_HEX[d.color ?? 'blue']}
                strokeWidth={22}
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
            offset += len;
            return el;
          })}
        <text x="50%" y="48%" textAnchor="middle" fontSize="26" fontWeight="600" fill="#1e1f21">
          {total}
        </text>
        <text x="50%" y="62%" textAnchor="middle" fontSize="11" fill="#6d6e6f">
          tasks
        </text>
      </svg>
      <figcaption className="space-y-1.5 text-xs">
        {data.map((d) => (
          <div key={d.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: COLOR_HEX[d.color ?? 'blue'] }} />
            <span className="text-ink-2">{d.label}</span>
            <span className="text-ink-muted">{d.value}</span>
          </div>
        ))}
      </figcaption>
    </figure>
  );
}

export function StatTile({ label, value, tone }: { label: string; value: number | string; tone?: 'red' | 'green' }) {
  return (
    <div className="card flex flex-col items-center justify-center px-4 py-5">
      <span className="text-xs text-ink-muted">{label}</span>
      <span
        className={`mt-1 text-3xl font-semibold tabular-nums ${tone === 'red' ? 'text-red-600' : tone === 'green' ? 'text-brand-green' : ''}`}
      >
        {value}
      </span>
    </div>
  );
}
