import { List } from 'lucide-react';
import { PROJECT_ICONS } from '@/lib/projectIcons';
import { COLOR_HEX } from '@/lib/colors';
import { cn } from '@/lib/cn';
import type { ColorName, ProjectIcon as Icon } from '@/types';


const SIZES = {
  xs: { box: 'h-4 w-4 rounded', icon: 'h-2.5 w-2.5' },
  sm: { box: 'h-6 w-6 rounded-md', icon: 'h-3.5 w-3.5' },
  md: { box: 'h-9 w-9 rounded-lg', icon: 'h-5 w-5' },
  lg: { box: 'h-12 w-12 rounded-xl', icon: 'h-6 w-6' },
};

export function ProjectIcon({
  icon,
  color,
  size = 'sm',
  className,
}: {
  icon: Icon;
  color: ColorName;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const I = PROJECT_ICONS[icon] ?? List;
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center text-white', SIZES[size].box, className)}
      style={{ backgroundColor: COLOR_HEX[color] }}
      aria-hidden="true"
    >
      <I className={SIZES[size].icon} strokeWidth={2.25} />
    </span>
  );
}

export function ColorChip({ color, className }: { color: ColorName; className?: string }) {
  return (
    <span
      className={cn('inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]', className)}
      style={{ backgroundColor: COLOR_HEX[color] }}
      aria-hidden="true"
    />
  );
}
