import type {
  CustomField,
  Gid,
  Project,
  Section,
  Story,
  StorySubtype,
  Task,
  Team,
  User,
  MyTasksSection,
  ProjectView,
  ColorName,
  ProjectIcon,
  StatusColor,
} from '@/types';
import { relativeDate } from '@/lib/dates';
import { DB_VERSION, emptyUserState, myOrderKey, type WorkspaceData } from '@/shared/db';

export { DB_VERSION };
export type { WorkspaceData };

export const PRIORITY_FIELD = 'cf_priority';
export const STATUS_FIELD = 'cf_status';
export const PRIORITY = { low: 'opt_low', medium: 'opt_medium', high: 'opt_high' } as const;
export const TASK_STATUS = {
  onTrack: 'opt_on_track',
  atRisk: 'opt_at_risk',
  offTrack: 'opt_off_track',
} as const;

export const ME = 'u_avery';

const users: User[] = [
  { gid: ME, name: 'Avery Chen', email: 'avery@tasklane.dev', color: 'coral', title: 'Product manager' },
  { gid: 'u_maya', name: 'Maya Patel', email: 'maya@tasklane.dev', color: 'purple', title: 'Design lead' },
  { gid: 'u_leo', name: 'Leo Martins', email: 'leo@tasklane.dev', color: 'blue', title: 'Frontend engineer' },
  { gid: 'u_sofia', name: 'Sofía Ramírez', email: 'sofia@tasklane.dev', color: 'green', title: 'Content strategist' },
  { gid: 'u_kenji', name: 'Kenji Watanabe', email: 'kenji@tasklane.dev', color: 'amber', title: 'Engineering manager' },
  { gid: 'u_amara', name: 'Amara Okafor', email: 'amara@tasklane.dev', color: 'teal', title: 'Marketing lead' },
  { gid: 'u_noah', name: 'Noah Fischer', email: 'noah@tasklane.dev', color: 'indigo', title: 'QA engineer' },
  { gid: 'u_priya', name: 'Priya Nair', email: 'priya@tasklane.dev', color: 'pink', title: 'Data analyst' },
];

const teams: Team[] = [
  {
    gid: 't_marketing',
    name: 'Marketing',
    description: 'Campaigns, content and the website.',
    members: [ME, 'u_sofia', 'u_amara', 'u_maya'],
  },
  {
    gid: 't_product',
    name: 'Product',
    description: 'Roadmap, launches and research.',
    members: [ME, 'u_maya', 'u_priya', 'u_kenji'],
  },
  {
    gid: 't_engineering',
    name: 'Engineering',
    description: 'Apps, platform and quality.',
    members: [ME, 'u_leo', 'u_kenji', 'u_noah'],
  },
];

const customFields: CustomField[] = [
  {
    gid: PRIORITY_FIELD,
    name: 'Priority',
    resource_subtype: 'enum',
    enum_options: [
      { gid: PRIORITY.low, name: 'Low', color: 'teal' },
      { gid: PRIORITY.medium, name: 'Medium', color: 'amber' },
      { gid: PRIORITY.high, name: 'High', color: 'purple' },
    ],
  },
  {
    gid: STATUS_FIELD,
    name: 'Status',
    resource_subtype: 'enum',
    enum_options: [
      { gid: TASK_STATUS.onTrack, name: 'On track', color: 'green' },
      { gid: TASK_STATUS.atRisk, name: 'At risk', color: 'yellow' },
      { gid: TASK_STATUS.offTrack, name: 'Off track', color: 'coral' },
    ],
  },
];

type P = 'low' | 'medium' | 'high' | null;
type S = 'onTrack' | 'atRisk' | 'offTrack' | null;

interface TaskSpec {
  name: string;
  section: number;
  assignee: Gid | null;
  start?: number | null;
  due?: number | null;
  done?: boolean;
  priority?: P;
  status?: S;
  notes?: string;
  my?: MyTasksSection;
  subtasks?: { name: string; done?: boolean; assignee?: Gid | null; due?: number }[];
  comments?: { by: Gid; text: string; hoursAgo: number }[];
  assignedBy?: Gid;
  likes?: Gid[];
}

interface ProjectSpec {
  gid: Gid;
  name: string;
  color: ColorName;
  icon: ProjectIcon;
  team: Gid;
  owner: Gid;
  members: Gid[];
  view: ProjectView;
  notes: string;
  due: number;
  status: { color: StatusColor; title: string; text: string; by: Gid; daysAgo: number };
  sections: string[];
  tasks: TaskSpec[];
  resources?: { title: string; url: string }[];
}

const projectSpecs: ProjectSpec[] = [
  {
    gid: 'p_website',
    name: 'Website relaunch',
    color: 'coral',
    icon: 'globe',
    team: 't_marketing',
    owner: ME,
    members: [ME, 'u_maya', 'u_leo', 'u_sofia', 'u_amara'],
    view: 'list',
    notes:
      'Relaunch the marketing site with a refreshed brand, faster pages and a clearer pricing story. Target: live before the spring campaign.',
    due: 34,
    status: {
      color: 'green',
      title: 'Design sign-off complete',
      text: 'Homepage and pricing designs are approved. Build has started and we are on schedule for the launch window.',
      by: ME,
      daysAgo: 2,
    },
    resources: [
      { title: 'Brand guidelines', url: 'https://example.com/brand' },
      { title: 'Site map', url: 'https://example.com/sitemap' },
    ],
    sections: ['Planning', 'Design', 'Build', 'Launch'],
    tasks: [
      {
        name: 'Define success metrics for the relaunch',
        section: 0,
        assignee: ME,
        start: -12,
        due: -6,
        done: true,
        priority: 'high',
        status: 'onTrack',
        notes: 'Agree on conversion, bounce rate and page speed targets with marketing.',
        my: 'recent',
      },
      {
        name: 'Audit existing pages and content',
        section: 0,
        assignee: 'u_sofia',
        start: -10,
        due: -4,
        done: true,
        priority: 'medium',
        status: 'onTrack',
      },
      {
        name: 'Finalize sitemap and navigation',
        section: 0,
        assignee: ME,
        start: -3,
        due: 0,
        priority: 'high',
        status: 'atRisk',
        notes: 'Merge the solutions pages and simplify the top navigation to five items.',
        my: 'today',
        assignedBy: 'u_amara',
        comments: [
          { by: 'u_amara', text: 'Can we keep "Customers" as a top-level item? Sales relies on it.', hoursAgo: 5 },
          { by: 'u_maya', text: 'Works for me, I will update the header mock.', hoursAgo: 3 },
        ],
        subtasks: [
          { name: 'Review analytics for top landing pages', done: true, assignee: ME },
          { name: 'Draft navigation proposal', assignee: ME, due: 0 },
          { name: 'Share with marketing for feedback', assignee: 'u_amara', due: 1 },
        ],
      },
      {
        name: 'Homepage hero design',
        section: 1,
        assignee: 'u_maya',
        start: -6,
        due: 2,
        priority: 'high',
        status: 'onTrack',
        likes: [ME, 'u_amara'],
        comments: [{ by: 'u_maya', text: 'Uploaded two hero directions. Leaning towards option B.', hoursAgo: 20 }],
      },
      {
        name: 'Pricing page layout',
        section: 1,
        assignee: 'u_maya',
        start: -2,
        due: 5,
        priority: 'medium',
        status: 'onTrack',
      },
      {
        name: 'Illustration style exploration',
        section: 1,
        assignee: 'u_amara',
        start: 1,
        due: 8,
        priority: 'low',
        status: null,
      },
      {
        name: 'Set up component library',
        section: 2,
        assignee: 'u_leo',
        start: -1,
        due: 6,
        priority: 'high',
        status: 'onTrack',
      },
      {
        name: 'Implement responsive header',
        section: 2,
        assignee: 'u_leo',
        start: 4,
        due: 10,
        priority: 'medium',
        status: null,
      },
      {
        name: 'Migrate blog posts to new CMS',
        section: 2,
        assignee: 'u_sofia',
        start: 3,
        due: 14,
        priority: 'medium',
        status: 'atRisk',
      },
      {
        name: 'Review page speed budget',
        section: 2,
        assignee: ME,
        start: 7,
        due: 12,
        priority: 'low',
        status: null,
        my: 'next_week',
      },
      {
        name: 'Launch announcement email',
        section: 3,
        assignee: 'u_amara',
        start: 20,
        due: 30,
        priority: 'medium',
        status: null,
      },
      {
        name: 'Go-live checklist',
        section: 3,
        assignee: ME,
        start: 28,
        due: 33,
        priority: 'high',
        status: null,
        my: 'later',
      },
    ],
  },
  {
    gid: 'p_launch',
    name: 'Q1 product launch',
    color: 'purple',
    icon: 'rocket',
    team: 't_product',
    owner: 'u_kenji',
    members: [ME, 'u_kenji', 'u_maya', 'u_priya', 'u_amara'],
    view: 'board',
    notes: 'Everything we need to ship the new reporting add-on to customers this quarter.',
    due: 45,
    status: {
      color: 'yellow',
      title: 'Beta feedback needs triage',
      text: 'Beta customers reported export issues. We are triaging this week; launch date is at risk if fixes slip.',
      by: 'u_kenji',
      daysAgo: 1,
    },
    sections: ['Backlog', 'In progress', 'Review', 'Done'],
    tasks: [
      { name: 'Pricing and packaging proposal', section: 0, assignee: 'u_priya', due: 9, priority: 'high', status: 'onTrack' },
      { name: 'Customer webinar outline', section: 0, assignee: 'u_amara', due: 16, priority: 'low' },
      { name: 'Localization plan', section: 0, assignee: null, due: 20, priority: 'medium' },
      {
        name: 'Write launch blog post',
        section: 1,
        assignee: ME,
        start: -1,
        due: 3,
        priority: 'medium',
        status: 'onTrack',
        my: 'today',
        assignedBy: 'u_kenji',
        comments: [{ by: 'u_kenji', text: 'Please include a customer quote from the beta.', hoursAgo: 26 }],
      },
      {
        name: 'Triage beta feedback',
        section: 1,
        assignee: 'u_kenji',
        start: -4,
        due: -1,
        priority: 'high',
        status: 'offTrack',
        subtasks: [
          { name: 'Export to CSV fails for large reports', assignee: 'u_leo' },
          { name: 'Chart colors unreadable in dark mode', assignee: 'u_maya', done: true },
        ],
      },
      { name: 'Sales enablement deck', section: 1, assignee: 'u_amara', start: 0, due: 7, priority: 'medium', status: 'atRisk' },
      { name: 'In-app onboarding tour', section: 2, assignee: 'u_maya', start: -5, due: 1, priority: 'high', status: 'onTrack' },
      {
        name: 'Update help center articles',
        section: 2,
        assignee: ME,
        due: -2,
        priority: 'medium',
        status: 'atRisk',
        my: 'recent',
      },
      { name: 'Beta program kickoff', section: 3, assignee: 'u_kenji', due: -14, done: true, priority: 'high' },
      { name: 'Competitive analysis', section: 3, assignee: 'u_priya', due: -9, done: true, priority: 'medium' },
    ],
  },
  {
    gid: 'p_mobile',
    name: 'Mobile app v2',
    color: 'blue',
    icon: 'code',
    team: 't_engineering',
    owner: 'u_leo',
    members: [ME, 'u_leo', 'u_kenji', 'u_noah', 'u_maya'],
    view: 'timeline',
    notes: 'Rebuild the mobile app with offline support and a faster task editor.',
    due: 60,
    status: {
      color: 'green',
      title: 'Sprint 1 wrapped',
      text: 'Offline storage prototype is merged. Sprint 2 planning is done.',
      by: 'u_leo',
      daysAgo: 4,
    },
    sections: ['Discovery', 'Sprint 1', 'Sprint 2', 'Release'],
    tasks: [
      { name: 'User interviews', section: 0, assignee: 'u_priya', start: -20, due: -12, done: true, priority: 'medium' },
      { name: 'Technical spike: offline sync', section: 0, assignee: 'u_leo', start: -15, due: -8, done: true, priority: 'high' },
      { name: 'Offline storage layer', section: 1, assignee: 'u_leo', start: -8, due: -1, done: true, priority: 'high' },
      { name: 'New task editor', section: 1, assignee: 'u_leo', start: -6, due: 3, priority: 'high', status: 'onTrack' },
      {
        name: 'Push notification settings',
        section: 1,
        assignee: 'u_noah',
        start: -3,
        due: 4,
        priority: 'medium',
        status: 'atRisk',
      },
      { name: 'Conflict resolution UX', section: 2, assignee: 'u_maya', start: 4, due: 13, priority: 'medium' },
      { name: 'Background sync scheduler', section: 2, assignee: 'u_leo', start: 6, due: 17, priority: 'high' },
      {
        name: 'Accessibility review',
        section: 2,
        assignee: ME,
        start: 9,
        due: 18,
        priority: 'medium',
        my: 'later',
      },
      { name: 'Beta release to TestFlight', section: 3, assignee: 'u_noah', start: 20, due: 25, priority: 'high' },
      { name: 'App store listing', section: 3, assignee: 'u_amara', start: 22, due: 30, priority: 'low' },
    ],
  },
  {
    gid: 'p_content',
    name: 'Content calendar',
    color: 'amber',
    icon: 'calendar',
    team: 't_marketing',
    owner: 'u_sofia',
    members: [ME, 'u_sofia', 'u_amara'],
    view: 'calendar',
    notes: 'Editorial plan for the blog, newsletter and social channels.',
    due: 40,
    status: {
      color: 'blue',
      title: 'Paused for relaunch',
      text: 'New posts are on hold until the website relaunch ships.',
      by: 'u_sofia',
      daysAgo: 6,
    },
    sections: ['Ideas', 'Writing', 'Scheduled', 'Published'],
    tasks: [
      { name: 'Customer story: Northwind', section: 1, assignee: 'u_sofia', due: 2, priority: 'medium' },
      { name: 'Newsletter: December edition', section: 2, assignee: 'u_amara', due: 5, priority: 'high' },
      { name: '5 planning templates roundup', section: 0, assignee: null, due: 11, priority: 'low' },
      { name: 'Webinar recap post', section: 1, assignee: 'u_sofia', due: 8, priority: 'medium' },
      {
        name: 'Review social copy for launch week',
        section: 1,
        assignee: ME,
        due: 1,
        priority: 'medium',
        my: 'today',
      },
      { name: 'Year in review', section: 2, assignee: 'u_sofia', due: 13, priority: 'high' },
      { name: 'Team spotlight: Design', section: 3, assignee: 'u_amara', due: -3, done: true, priority: 'low' },
      { name: 'Product tips: keyboard shortcuts', section: 3, assignee: 'u_sofia', due: -7, done: true, priority: 'low' },
    ],
  },
  {
    gid: 'p_bugs',
    name: 'Bug triage',
    color: 'green',
    icon: 'bug',
    team: 't_engineering',
    owner: 'u_noah',
    members: [ME, 'u_noah', 'u_leo', 'u_kenji'],
    view: 'list',
    notes: 'Incoming bugs from support and QA. Triage daily.',
    due: 90,
    status: {
      color: 'red',
      title: 'Backlog is growing',
      text: 'Inflow doubled after the beta. We need one more engineer on rotation.',
      by: 'u_noah',
      daysAgo: 3,
    },
    sections: ['New', 'Investigating', 'Fixed'],
    tasks: [
      { name: 'Login loop on Safari private mode', section: 0, assignee: 'u_noah', due: 1, priority: 'high', status: 'offTrack' },
      { name: 'Date picker shows wrong week start', section: 0, assignee: null, due: 6, priority: 'low' },
      {
        name: 'Attachments fail above 25 MB',
        section: 1,
        assignee: 'u_leo',
        due: 2,
        priority: 'high',
        status: 'atRisk',
      },
      {
        name: 'Verify fix for duplicate notifications',
        section: 1,
        assignee: ME,
        due: 4,
        priority: 'medium',
        my: 'next_week',
        assignedBy: 'u_noah',
      },
      { name: 'Board columns jitter while scrolling', section: 2, assignee: 'u_leo', due: -2, done: true, priority: 'medium' },
    ],
  },
];

const personalTasks: Omit<TaskSpec, 'section'>[] = [
  { name: 'Prepare 1:1 agenda with Kenji', assignee: ME, due: 0, my: 'today' },
  { name: 'Book travel for offsite', assignee: ME, due: 9, my: 'later' },
  { name: 'Read Q4 research summary', assignee: ME, due: -1, my: 'recent' },
  { name: 'Submit expense report', assignee: ME, due: -8, done: true, my: 'recent' },
];

export function buildSeed(base: Date = new Date()): WorkspaceData {
  const now = base.getTime();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();
  const daysAgo = (d: number) => hoursAgo(d * 24);
  const day = (offset: number) => relativeDate(offset, base);

  let n = 0;
  const gid = (prefix: string) => `${prefix}${(1200000000 + ++n).toString()}`;

  const db: WorkspaceData = {
    version: DB_VERSION,
    workspace: { gid: 'w_demo', name: 'Tasklane Demo' },
    users: Object.fromEntries(users.map((u) => [u.gid, u])),
    teams: Object.fromEntries(teams.map((t) => [t.gid, t])),
    customFields: Object.fromEntries(customFields.map((f) => [f.gid, f])),
    projects: {},
    sections: {},
    tasks: {},
    stories: {},
    messages: [],
    goals: [],
    portfolios: [],
    order: {},
    userState: Object.fromEntries(users.map((u) => [u.gid, emptyUserState()])),
  };
  db.userState[ME] = {
    starred: ['p_website', 'p_launch'],
    inbox: { read: [], archived: [] },
    recentProjects: ['p_website', 'p_launch', 'p_mobile', 'p_content', 'p_bugs'],
  };

  const story = (
    task: Gid,
    by: Gid,
    subtype: StorySubtype,
    text: string,
    at: string,
    type: 'comment' | 'system' = 'system',
  ) => {
    const s: Story = { gid: gid('s'), task, type, resource_subtype: subtype, text, created_by: by, created_at: at };
    db.stories[s.gid] = s;
    return s;
  };

  const makeTask = (spec: Omit<TaskSpec, 'section'>, membership: { project: Gid; section: Gid } | null, creator: Gid, idx: number) => {
    const createdHours = 24 * 14 - idx * 7;
    const t: Task = {
      gid: gid(''),
      name: spec.name,
      notes: spec.notes ?? '',
      completed: !!spec.done,
      completed_at: spec.done ? daysAgo(Math.max(1, -(spec.due ?? -1))) : null,
      assignee: spec.assignee,
      assignee_section: spec.my ?? 'recent',
      start_on: spec.start != null ? day(spec.start) : null,
      due_on: spec.due != null ? day(spec.due) : null,
      memberships: membership ? [membership] : [],
      parent: null,
      tags: [],
      custom_fields: {
        [PRIORITY_FIELD]: spec.priority ? PRIORITY[spec.priority] : null,
        [STATUS_FIELD]: spec.status ? TASK_STATUS[spec.status] : null,
      },
      followers: Array.from(new Set([creator, ...(spec.assignee ? [spec.assignee] : [])])),
      likes: spec.likes ?? [],
      dependencies: [],
      created_by: creator,
      created_at: hoursAgo(createdHours),
      modified_at: hoursAgo(Math.max(1, createdHours - 24)),
    };
    db.tasks[t.gid] = t;
    story(t.gid, creator, 'added_to_task', 'created this task', t.created_at);
    if (spec.assignee && spec.assignee !== creator) {
      const by = spec.assignedBy ?? creator;
      const name = db.users[spec.assignee].name;
      story(
        t.gid,
        by,
        'assigned',
        `assigned to ${name}`,
        hoursAgo(spec.assignedBy ? 8 + (idx % 5) * 3 : createdHours - 1),
      );
    }
    for (const c of spec.comments ?? []) {
      story(t.gid, c.by, 'comment_added', c.text, hoursAgo(c.hoursAgo), 'comment');
      if (!t.followers.includes(c.by)) t.followers.push(c.by);
    }
    if (spec.done) {
      story(t.gid, spec.assignee ?? creator, 'marked_complete', 'marked this task complete', t.completed_at!);
    }
    if (t.assignee) (db.order[myOrderKey(t.assignee, t.assignee_section)] ??= []).push(t.gid);
    (spec.subtasks ?? []).forEach((st, i) => {
      const sub: Task = {
        ...t,
        gid: gid(''),
        name: st.name,
        notes: '',
        completed: !!st.done,
        completed_at: st.done ? hoursAgo(30) : null,
        assignee: st.assignee ?? null,
        assignee_section: 'recent',
        start_on: null,
        due_on: st.due != null ? day(st.due) : null,
        memberships: [],
        parent: t.gid,
        custom_fields: {},
        followers: Array.from(new Set([creator, ...(st.assignee ? [st.assignee] : [])])),
        likes: [],
        created_at: hoursAgo(createdHours - 2 - i),
      };
      db.tasks[sub.gid] = sub;
      story(sub.gid, creator, 'added_to_task', 'created this task', sub.created_at);
      story(t.gid, creator, 'subtask_added', `added subtask "${sub.name}"`, sub.created_at);
      (db.order[`sub:${t.gid}`] ??= []).push(sub.gid);
    });
    return t;
  };

  for (const spec of projectSpecs) {
    const sectionIds = spec.sections.map((name) => {
      const s: Section = { gid: gid('sec'), name, project: spec.gid };
      db.sections[s.gid] = s;
      db.order[s.gid] = [];
      return s.gid;
    });
    const update = {
      gid: gid('su'),
      color: spec.status.color,
      title: spec.status.title,
      text: spec.status.text,
      author: spec.status.by,
      created_at: daysAgo(spec.status.daysAgo),
    };
    const p: Project = {
      gid: spec.gid,
      name: spec.name,
      color: spec.color,
      icon: spec.icon,
      owner: spec.owner,
      members: spec.members,
      team: spec.team,
      archived: false,
      notes: spec.notes,
      current_status: update,
      status_updates: [update],
      default_view: spec.view,
      custom_field_settings: [PRIORITY_FIELD, STATUS_FIELD],
      sections: sectionIds,
      resources: (spec.resources ?? []).map((r) => ({ ...r, gid: gid('r') })),
      created_at: daysAgo(21),
      due_on: day(spec.due),
    };
    db.projects[p.gid] = p;
    spec.tasks.forEach((ts, i) => {
      const creator = spec.owner;
      const t = makeTask(ts, { project: p.gid, section: sectionIds[ts.section] }, creator, i);
      db.order[sectionIds[ts.section]].push(t.gid);
    });
  }

  personalTasks.forEach((ts, i) => makeTask(ts, null, ME, i));

  // A couple of cross-task dependencies.
  const byName = (name: string) => Object.values(db.tasks).find((t) => t.name === name)!;
  byName('Implement responsive header').dependencies.push(byName('Set up component library').gid);
  byName('Go-live checklist').dependencies.push(byName('Migrate blog posts to new CMS').gid);
  byName('Write launch blog post').followers.push('u_amara');

  db.messages = [
    {
      gid: gid('m'),
      project: 'p_website',
      author: 'u_amara',
      title: 'Launch date proposal',
      text: 'Proposing we go live on the first Tuesday after the campaign kickoff. Any objections?',
      created_at: daysAgo(3),
    },
    {
      gid: gid('m'),
      project: 'p_website',
      author: ME,
      title: 'Weekly sync notes',
      text: 'Design is approved. Build starts this week. Leo is pairing with Maya on the component library.',
      created_at: daysAgo(1),
    },
    {
      gid: gid('m'),
      project: 'p_launch',
      author: 'u_kenji',
      title: 'Beta feedback themes',
      text: 'Top three themes: export reliability, dark mode contrast and onboarding length.',
      created_at: daysAgo(2),
    },
  ];

  db.goals = [
    {
      gid: 'g_1',
      name: 'Grow trial-to-paid conversion to 12%',
      owner: 'u_amara',
      due_on: day(70),
      progress: 64,
      status: 'green',
      team: 't_marketing',
      projects: ['p_website', 'p_content'],
    },
    {
      gid: 'g_2',
      name: 'Ship reporting add-on to all customers',
      owner: 'u_kenji',
      due_on: day(45),
      progress: 41,
      status: 'yellow',
      team: 't_product',
      projects: ['p_launch'],
    },
    {
      gid: 'g_3',
      name: 'Mobile app rating above 4.6',
      owner: 'u_leo',
      due_on: day(90),
      progress: 30,
      status: 'green',
      team: 't_engineering',
      projects: ['p_mobile'],
    },
    {
      gid: 'g_4',
      name: 'Resolve high-priority bugs within 3 days',
      owner: 'u_noah',
      due_on: day(30),
      progress: 22,
      status: 'red',
      team: 't_engineering',
      projects: ['p_bugs'],
    },
  ];

  db.portfolios = [
    { gid: 'pf_q1', name: 'Q1 initiatives', color: 'coral', owner: ME, projects: ['p_website', 'p_launch', 'p_mobile'] },
    { gid: 'pf_eng', name: 'Engineering health', color: 'blue', owner: 'u_kenji', projects: ['p_mobile', 'p_bugs'] },
  ];

  return db;
}

/** A fresh workspace for a real team: shared custom fields and one team, no demo content. */
export function emptyWorkspace(name = 'Tasklane'): WorkspaceData {
  return {
    version: DB_VERSION,
    workspace: { gid: 'w_main', name },
    users: {},
    teams: { t_general: { gid: 't_general', name: 'General', description: 'Everyone in the workspace.', members: [] } },
    customFields: Object.fromEntries(customFields.map((f) => [f.gid, f])),
    projects: {},
    sections: {},
    tasks: {},
    stories: {},
    messages: [],
    goals: [],
    portfolios: [],
    order: {},
    userState: {},
  };
}

/** Demo accounts (seeded only when SEED_DEMO is set). */
export const DEMO_USERS = users;
