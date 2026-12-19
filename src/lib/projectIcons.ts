import {
  Briefcase,
  Bug,
  CalendarDays,
  Code2,
  Globe,
  KanbanSquare,
  List,
  Megaphone,
  Rocket,
  Star,
  type LucideIcon,
} from 'lucide-react';
import type { ProjectIcon as Icon } from '@/types';

export const PROJECT_ICONS: Record<Icon, LucideIcon> = {
  list: List,
  board: KanbanSquare,
  rocket: Rocket,
  calendar: CalendarDays,
  bug: Bug,
  star: Star,
  megaphone: Megaphone,
  code: Code2,
  globe: Globe,
  briefcase: Briefcase,
};
