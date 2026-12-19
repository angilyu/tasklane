import { UserRound } from 'lucide-react';
import { useStore } from '@/store';
import { COLOR_HEX } from '@/lib/colors';
import { cn } from '@/lib/cn';
import type { Gid, User } from '@/types';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

const SIZES = { xs: 'h-5 w-5 text-[9px]', sm: 'h-6 w-6 text-[10px]', md: 'h-7 w-7 text-xs', lg: 'h-9 w-9 text-sm', xl: 'h-14 w-14 text-lg' };

export function Avatar({
  user,
  size = 'sm',
  className,
  ring = false,
}: {
  user: User | null | undefined;
  size?: keyof typeof SIZES;
  className?: string;
  ring?: boolean;
}) {
  if (!user) {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-ink-faint text-ink-faint',
          SIZES[size],
          className,
        )}
        aria-hidden="true"
      >
        <UserRound className="h-3/5 w-3/5" />
      </span>
    );
  }
  return (
    <span
      title={user.name}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-ink',
        ring && 'ring-2 ring-white',
        SIZES[size],
        className,
      )}
      style={{ backgroundColor: COLOR_HEX[user.color] }}
    >
      {initials(user.name)}
    </span>
  );
}

export function UserAvatar({ gid, ...rest }: { gid: Gid | null | undefined } & Omit<Parameters<typeof Avatar>[0], 'user'>) {
  const user = useStore((s) => (gid ? s.users[gid] : undefined));
  return <Avatar user={user} {...rest} />;
}

export function AvatarStack({ gids, max = 3, size = 'sm' }: { gids: Gid[]; max?: number; size?: keyof typeof SIZES }) {
  const users = useStore((s) => s.users);
  const shown = gids.slice(0, max);
  const extra = gids.length - shown.length;
  return (
    <span className="inline-flex items-center -space-x-1">
      {shown.map((g) => (
        <Avatar key={g} user={users[g]} size={size} ring />
      ))}
      {extra > 0 && (
        <span
          className={cn(
            'inline-flex items-center justify-center rounded-full bg-line-soft font-medium text-ink-muted ring-2 ring-white',
            SIZES[size],
          )}
        >
          +{extra}
        </span>
      )}
    </span>
  );
}
