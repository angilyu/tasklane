import type { ProjectIcon, ColorName } from '@/types';

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  icon: ProjectIcon;
  color: ColorName;
  sections: { name: string; tasks: string[] }[];
}

export const BLANK_SECTIONS = [{ name: 'To do', tasks: [] }, { name: 'Doing', tasks: [] }, { name: 'Done', tasks: [] }];

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'campaign',
    name: 'Marketing campaign',
    description: 'Plan assets, channels and launch tasks.',
    icon: 'megaphone',
    color: 'pink',
    sections: [
      { name: 'Strategy', tasks: ['Define audience and goals', 'Set campaign budget'] },
      { name: 'Assets', tasks: ['Write ad copy', 'Design social graphics', 'Record promo video'] },
      { name: 'Launch', tasks: ['Schedule posts', 'Send announcement email'] },
      { name: 'Measure', tasks: ['Report on results'] },
    ],
  },
  {
    id: 'bugs',
    name: 'Bug tracking',
    description: 'Capture, prioritize and fix issues.',
    icon: 'bug',
    color: 'green',
    sections: [
      { name: 'New', tasks: ['Example: crash on startup'] },
      { name: 'Triaged', tasks: [] },
      { name: 'In progress', tasks: [] },
      { name: 'Fixed', tasks: [] },
    ],
  },
  {
    id: 'roadmap',
    name: 'Product roadmap',
    description: 'Track initiatives by quarter.',
    icon: 'star',
    color: 'indigo',
    sections: [
      { name: 'Now', tasks: ['Discovery interviews', 'Prototype onboarding'] },
      { name: 'Next', tasks: ['Usage analytics', 'Team permissions'] },
      { name: 'Later', tasks: ['Public API'] },
    ],
  },
];
