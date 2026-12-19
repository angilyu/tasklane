import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { format } from 'date-fns';
import { buildSeed, DB_VERSION, type Db } from '@/data/seed';
import { newGid, nowIso } from '@/lib/ids';
import { parseDateOnly } from '@/lib/dates';
import { BLANK_SECTIONS, PROJECT_TEMPLATES } from '@/lib/templates';
import { sectionTasks, subtasksOf } from '@/lib/selectors';
import type {
  ColorName,
  DateOnly,
  Gid,
  Goal,
  MyTasksSection,
  Project,
  ProjectIcon,
  ProjectView,
  StatusColor,
  StorySubtype,
  Task,
} from '@/types';

export interface NewTaskInput {
  name: string;
  project?: Gid | null;
  section?: Gid | null;
  assignee?: Gid | null;
  due_on?: DateOnly | null;
  start_on?: DateOnly | null;
  parent?: Gid | null;
  notes?: string;
  assignee_section?: MyTasksSection;
  /** Insert after this task in the ordering, otherwise append. */
  after?: Gid | null;
  /** Insert at the top of the section. */
  atStart?: boolean;
  custom_fields?: Record<Gid, Gid | null>;
}

export interface NewProjectInput {
  name: string;
  team?: Gid;
  color?: ColorName;
  icon?: ProjectIcon;
  template?: string | null;
  default_view?: ProjectView;
  notes?: string;
}

export type TaskPatch = Partial<Pick<Task, 'name' | 'notes' | 'assignee' | 'start_on' | 'due_on' | 'assignee_section'>>;

export interface Actions {
  resetDemo: () => void;
  createTask: (input: NewTaskInput) => Gid;
  updateTask: (gid: Gid, patch: TaskPatch) => void;
  setCustomField: (gid: Gid, field: Gid, option: Gid | null) => void;
  setCompleted: (gid: Gid, completed: boolean) => void;
  deleteTasks: (gids: Gid[]) => void;
  duplicateTask: (gid: Gid) => Gid | null;
  moveTask: (gid: Gid, project: Gid, section: Gid, index?: number) => void;
  applyLayout: (layout: Record<string, Gid[]>, kind: 'project' | 'my') => void;
  addToProject: (gid: Gid, project: Gid) => void;
  removeFromProject: (gid: Gid, project: Gid) => void;
  addDependency: (gid: Gid, dep: Gid) => void;
  removeDependency: (gid: Gid, dep: Gid) => void;
  toggleLike: (gid: Gid) => void;
  toggleFollow: (gid: Gid, user?: Gid) => void;
  addComment: (gid: Gid, text: string) => void;
  addSection: (project: Gid, name: string, index?: number) => Gid;
  renameSection: (gid: Gid, name: string) => void;
  deleteSection: (gid: Gid) => void;
  createProject: (input: NewProjectInput) => Gid;
  updateProject: (gid: Gid, patch: Partial<Pick<Project, 'name' | 'notes' | 'color' | 'icon' | 'default_view' | 'archived' | 'due_on'>>) => void;
  deleteProject: (gid: Gid) => void;
  toggleStar: (gid: Gid) => void;
  addProjectMember: (gid: Gid, user: Gid) => void;
  postStatusUpdate: (gid: Gid, update: { color: StatusColor; title: string; text: string }) => void;
  addResource: (gid: Gid, title: string, url: string) => void;
  postMessage: (project: Gid, title: string, text: string) => void;
  markRead: (stories: Gid[]) => void;
  setArchived: (stories: Gid[], archived: boolean) => void;
  inviteUser: (email: string) => Gid;
  addGoal: (goal: Omit<Goal, 'gid'>) => Gid;
  updateGoal: (gid: Gid, patch: Partial<Goal>) => void;
  visitProject: (gid: Gid) => void;
}

export type State = Db & Actions;

const fmt = (d: DateOnly) => format(parseDateOnly(d), 'MMM d');

function addStory(db: Db, task: Gid, subtype: StorySubtype, text: string, type: 'comment' | 'system' = 'system') {
  const gid = newGid();
  db.stories[gid] = { gid, task, type, resource_subtype: subtype, text, created_by: db.me, created_at: nowIso() };
  return gid;
}

function follow(task: Task, user: Gid | null | undefined) {
  if (user && !task.followers.includes(user)) task.followers.push(user);
}

function removeFromOrders(db: Db, gid: Gid) {
  for (const key of Object.keys(db.order)) {
    const i = db.order[key].indexOf(gid);
    if (i >= 0) db.order[key].splice(i, 1);
  }
}

function insertOrder(db: Db, key: string, gid: Gid, opts: { after?: Gid | null; atStart?: boolean; index?: number }) {
  const list = (db.order[key] ??= []);
  const existing = list.indexOf(gid);
  if (existing >= 0) list.splice(existing, 1);
  if (opts.index != null) list.splice(Math.min(opts.index, list.length), 0, gid);
  else if (opts.atStart) list.unshift(gid);
  else if (opts.after && list.includes(opts.after)) list.splice(list.indexOf(opts.after) + 1, 0, gid);
  else list.push(gid);
}

/** Rebuild the ordering hint for a section so it reflects what is rendered. */
function normalizeSectionOrder(db: Db, section: Gid) {
  db.order[section] = sectionTasks(db, section).map((t) => t.gid);
}

function dateStory(t: Task): string {
  if (!t.due_on && !t.start_on) return 'removed the due date';
  if (t.start_on && t.due_on && t.start_on !== t.due_on) return `changed the dates to ${fmt(t.start_on)} – ${fmt(t.due_on)}`;
  return `changed the due date to ${fmt((t.due_on ?? t.start_on)!)}`;
}

function cloneSeed(): Db {
  return buildSeed(new Date());
}

export const useStore = create<State>()(
  persist(
    immer((set, get) => ({
      ...cloneSeed(),

      resetDemo: () => set(cloneSeed()),

      createTask: (input) => {
        const gid = newGid();
        set((db) => {
          const sectionName =
            input.project && !input.section ? db.projects[input.project]?.sections[0] : input.section ?? null;
          const project = input.project ?? (sectionName ? db.sections[sectionName]?.project : null);
          const t: Task = {
            gid,
            name: input.name,
            notes: input.notes ?? '',
            completed: false,
            completed_at: null,
            assignee: input.assignee ?? null,
            assignee_section: input.assignee_section ?? 'recent',
            start_on: input.start_on ?? null,
            due_on: input.due_on ?? null,
            memberships: project && sectionName ? [{ project, section: sectionName }] : [],
            parent: input.parent ?? null,
            tags: [],
            custom_fields: input.custom_fields ?? {},
            followers: [db.me],
            likes: [],
            dependencies: [],
            created_by: db.me,
            created_at: nowIso(),
            modified_at: nowIso(),
          };
          follow(t, t.assignee);
          db.tasks[gid] = t;
          addStory(db, gid, 'added_to_task', 'created this task');
          if (t.assignee && t.assignee !== db.me) {
            addStory(db, gid, 'assigned', `assigned to ${db.users[t.assignee].name}`);
          }
          if (t.parent) {
            insertOrder(db, `sub:${t.parent}`, gid, { after: input.after, atStart: input.atStart });
            const parent = db.tasks[t.parent];
            if (parent) addStory(db, parent.gid, 'subtask_added', `added subtask "${t.name}"`);
          } else if (sectionName) {
            insertOrder(db, sectionName, gid, { after: input.after, atStart: input.atStart });
          }
          if (t.assignee === db.me) {
            insertOrder(db, `my:${t.assignee_section}`, gid, { after: input.after, atStart: input.atStart });
          }
        });
        return gid;
      },

      updateTask: (gid, patch) =>
        set((db) => {
          const t = db.tasks[gid];
          if (!t) return;
          if (patch.name !== undefined && patch.name !== t.name) {
            const hadName = t.name.trim().length > 0;
            t.name = patch.name;
            if (hadName) addStory(db, gid, 'name_changed', `changed the name to "${patch.name}"`);
          }
          if (patch.notes !== undefined && patch.notes !== t.notes) {
            t.notes = patch.notes;
            addStory(db, gid, 'notes_changed', 'changed the description');
          }
          if (patch.assignee !== undefined && patch.assignee !== t.assignee) {
            t.assignee = patch.assignee;
            removeFromList(db, 'my:', gid);
            if (patch.assignee) {
              t.assignee_section = 'recent';
              follow(t, patch.assignee);
              if (patch.assignee === db.me) insertOrder(db, 'my:recent', gid, { atStart: true });
              addStory(db, gid, 'assigned', `assigned to ${db.users[patch.assignee]?.name ?? 'someone'}`);
            } else {
              addStory(db, gid, 'unassigned', 'unassigned this task');
            }
          }
          const datesChanged =
            (patch.due_on !== undefined && patch.due_on !== t.due_on) ||
            (patch.start_on !== undefined && patch.start_on !== t.start_on);
          if (patch.due_on !== undefined) t.due_on = patch.due_on;
          if (patch.start_on !== undefined) t.start_on = patch.start_on;
          if (t.start_on && !t.due_on) {
            t.due_on = t.start_on;
            t.start_on = null;
          }
          if (t.start_on && t.due_on && t.start_on > t.due_on) t.start_on = t.due_on;
          if (datesChanged) addStory(db, gid, 'due_date_changed', dateStory(t));
          if (patch.assignee_section !== undefined && patch.assignee_section !== t.assignee_section) {
            t.assignee_section = patch.assignee_section;
            if (t.assignee === db.me) {
              removeFromList(db, 'my:', gid);
              insertOrder(db, `my:${patch.assignee_section}`, gid, {});
            }
          }
          t.modified_at = nowIso();
        }),

      setCustomField: (gid, field, option) =>
        set((db) => {
          const t = db.tasks[gid];
          const f = db.customFields[field];
          if (!t || !f || (t.custom_fields[field] ?? null) === option) return;
          t.custom_fields[field] = option;
          const opt = f.enum_options.find((o) => o.gid === option);
          addStory(db, gid, 'enum_custom_field_changed', opt ? `changed ${f.name} to ${opt.name}` : `cleared ${f.name}`);
          t.modified_at = nowIso();
        }),

      setCompleted: (gid, completed) =>
        set((db) => {
          const t = db.tasks[gid];
          if (!t || t.completed === completed) return;
          t.completed = completed;
          t.completed_at = completed ? nowIso() : null;
          t.modified_at = nowIso();
          addStory(
            db,
            gid,
            completed ? 'marked_complete' : 'marked_incomplete',
            completed ? 'marked this task complete' : 'marked this task incomplete',
          );
        }),

      deleteTasks: (gids) =>
        set((db) => {
          const queue = [...gids];
          while (queue.length) {
            const gid = queue.pop()!;
            if (!db.tasks[gid]) continue;
            for (const sub of Object.values(db.tasks)) if (sub.parent === gid) queue.push(sub.gid);
            delete db.tasks[gid];
            removeFromOrders(db, gid);
            delete db.order[`sub:${gid}`];
            for (const s of Object.values(db.stories)) if (s.task === gid) delete db.stories[s.gid];
            for (const t of Object.values(db.tasks)) {
              const i = t.dependencies.indexOf(gid);
              if (i >= 0) t.dependencies.splice(i, 1);
            }
          }
        }),

      duplicateTask: (gid) => {
        const src = get().tasks[gid];
        if (!src) return null;
        const copy = newGid();
        set((db) => {
          const t: Task = {
            ...JSON.parse(JSON.stringify(src)),
            gid: copy,
            name: `Duplicate of ${src.name}`,
            completed: false,
            completed_at: null,
            likes: [],
            followers: [db.me],
            created_by: db.me,
            created_at: nowIso(),
            modified_at: nowIso(),
          };
          follow(t, t.assignee);
          db.tasks[copy] = t;
          for (const m of t.memberships) insertOrder(db, m.section, copy, { after: gid });
          if (t.parent) insertOrder(db, `sub:${t.parent}`, copy, { after: gid });
          if (t.assignee === db.me) insertOrder(db, `my:${t.assignee_section}`, copy, { after: gid });
          addStory(db, copy, 'duplicated', `duplicated this task from "${src.name}"`);
          for (const sub of subtasksOf(db, gid)) {
            const subGid = newGid();
            db.tasks[subGid] = {
              ...JSON.parse(JSON.stringify(sub)),
              gid: subGid,
              parent: copy,
              completed: false,
              completed_at: null,
              created_at: nowIso(),
            };
            insertOrder(db, `sub:${copy}`, subGid, {});
          }
        });
        return copy;
      },

      moveTask: (gid, project, section, index) =>
        set((db) => {
          const t = db.tasks[gid];
          if (!t) return;
          const m = t.memberships.find((x) => x.project === project);
          const from = m?.section;
          if (m) m.section = section;
          else t.memberships.push({ project, section });
          if (from) {
            db.order[from] = (db.order[from] ?? []).filter((x) => x !== gid);
          }
          normalizeSectionOrder(db, section);
          insertOrder(db, section, gid, { index: index ?? db.order[section].length });
          if (from && from !== section) {
            addStory(
              db,
              gid,
              'section_changed',
              `moved this task from "${db.sections[from]?.name}" to "${db.sections[section]?.name}" in ${db.projects[project]?.name}`,
            );
          }
        }),

      applyLayout: (layout, kind) =>
        set((db) => {
          for (const [container, ids] of Object.entries(layout)) {
            if (kind === 'my') {
              const sectionId = container as MyTasksSection;
              for (const id of ids) {
                const t = db.tasks[id];
                if (t && t.assignee_section !== sectionId) t.assignee_section = sectionId;
              }
              db.order[`my:${sectionId}`] = [...ids];
            } else {
              const section = db.sections[container];
              if (!section) continue;
              for (const id of ids) {
                const t = db.tasks[id];
                if (!t) continue;
                const m = t.memberships.find((x) => x.project === section.project);
                if (m && m.section !== container) {
                  const fromName = db.sections[m.section]?.name;
                  m.section = container;
                  addStory(
                    db,
                    id,
                    'section_changed',
                    `moved this task from "${fromName}" to "${section.name}" in ${db.projects[section.project]?.name}`,
                  );
                }
              }
              db.order[container] = [...ids];
            }
          }
        }),

      addToProject: (gid, project) =>
        set((db) => {
          const t = db.tasks[gid];
          const p = db.projects[project];
          if (!t || !p || t.memberships.some((m) => m.project === project) || !p.sections[0]) return;
          t.memberships.push({ project, section: p.sections[0] });
          insertOrder(db, p.sections[0], gid, {});
          addStory(db, gid, 'added_to_project', `added this task to ${p.name}`);
        }),

      removeFromProject: (gid, project) =>
        set((db) => {
          const t = db.tasks[gid];
          if (!t) return;
          const m = t.memberships.find((x) => x.project === project);
          if (!m) return;
          t.memberships = t.memberships.filter((x) => x.project !== project);
          db.order[m.section] = (db.order[m.section] ?? []).filter((x) => x !== gid);
          addStory(db, gid, 'removed_from_project', `removed this task from ${db.projects[project]?.name}`);
        }),

      addDependency: (gid, dep) =>
        set((db) => {
          const t = db.tasks[gid];
          if (!t || gid === dep || t.dependencies.includes(dep) || !db.tasks[dep]) return;
          t.dependencies.push(dep);
          addStory(db, gid, 'dependency_added', `marked this task as blocked by "${db.tasks[dep].name}"`);
        }),

      removeDependency: (gid, dep) =>
        set((db) => {
          const t = db.tasks[gid];
          if (t) t.dependencies = t.dependencies.filter((d) => d !== dep);
        }),

      toggleLike: (gid) =>
        set((db) => {
          const t = db.tasks[gid];
          if (!t) return;
          const i = t.likes.indexOf(db.me);
          if (i >= 0) t.likes.splice(i, 1);
          else t.likes.push(db.me);
        }),

      toggleFollow: (gid, user) =>
        set((db) => {
          const t = db.tasks[gid];
          const who = user ?? db.me;
          if (!t) return;
          const i = t.followers.indexOf(who);
          if (i >= 0) t.followers.splice(i, 1);
          else t.followers.push(who);
        }),

      addComment: (gid, text) =>
        set((db) => {
          const t = db.tasks[gid];
          if (!t || !text.trim()) return;
          addStory(db, gid, 'comment_added', text.trim(), 'comment');
          follow(t, db.me);
        }),

      addSection: (project, name, index) => {
        const gid = newGid();
        set((db) => {
          const p = db.projects[project];
          if (!p) return;
          db.sections[gid] = { gid, name, project };
          db.order[gid] = [];
          if (index == null) p.sections.push(gid);
          else p.sections.splice(index, 0, gid);
        });
        return gid;
      },

      renameSection: (gid, name) =>
        set((db) => {
          if (db.sections[gid] && name.trim()) db.sections[gid].name = name.trim();
        }),

      deleteSection: (gid) =>
        set((db) => {
          const s = db.sections[gid];
          if (!s) return;
          const p = db.projects[s.project];
          const remaining = p.sections.filter((x) => x !== gid);
          if (remaining.length === 0) return;
          const target = remaining[0];
          for (const t of sectionTasks(db, gid)) {
            const m = t.memberships.find((x) => x.section === gid);
            if (m) m.section = target;
            (db.order[target] ??= []).push(t.gid);
          }
          p.sections = remaining;
          delete db.sections[gid];
          delete db.order[gid];
        }),

      createProject: (input) => {
        const gid = newGid();
        set((db) => {
          const template = PROJECT_TEMPLATES.find((t) => t.id === input.template);
          const sections = template?.sections ?? BLANK_SECTIONS;
          const p: Project = {
            gid,
            name: input.name.trim() || 'Untitled project',
            color: input.color ?? template?.color ?? 'coral',
            icon: input.icon ?? template?.icon ?? 'list',
            owner: db.me,
            members: [db.me],
            team: input.team ?? Object.keys(db.teams)[0],
            archived: false,
            notes: input.notes ?? template?.description ?? '',
            current_status: null,
            status_updates: [],
            default_view: input.default_view ?? 'list',
            custom_field_settings: Object.keys(db.customFields),
            sections: [],
            resources: [],
            created_at: nowIso(),
            due_on: null,
          };
          db.projects[gid] = p;
          for (const sec of sections) {
            const sg = newGid();
            db.sections[sg] = { gid: sg, name: sec.name, project: gid };
            db.order[sg] = [];
            p.sections.push(sg);
            for (const name of sec.tasks) {
              const tg = newGid();
              db.tasks[tg] = {
                gid: tg,
                name,
                notes: '',
                completed: false,
                completed_at: null,
                assignee: null,
                assignee_section: 'recent',
                start_on: null,
                due_on: null,
                memberships: [{ project: gid, section: sg }],
                parent: null,
                tags: [],
                custom_fields: {},
                followers: [db.me],
                likes: [],
                dependencies: [],
                created_by: db.me,
                created_at: nowIso(),
                modified_at: nowIso(),
              };
              db.order[sg].push(tg);
              addStory(db, tg, 'added_to_task', 'created this task');
            }
          }
          db.recentProjects = [gid, ...db.recentProjects.filter((x) => x !== gid)].slice(0, 10);
        });
        return gid;
      },

      updateProject: (gid, patch) =>
        set((db) => {
          const p = db.projects[gid];
          if (p) Object.assign(p, patch);
        }),

      deleteProject: (gid) =>
        set((db) => {
          const p = db.projects[gid];
          if (!p) return;
          for (const t of Object.values(db.tasks)) {
            if (t.memberships.some((m) => m.project === gid)) {
              t.memberships = t.memberships.filter((m) => m.project !== gid);
            }
          }
          for (const s of p.sections) {
            delete db.sections[s];
            delete db.order[s];
          }
          delete db.projects[gid];
          db.starred = db.starred.filter((x) => x !== gid);
          db.recentProjects = db.recentProjects.filter((x) => x !== gid);
          for (const pf of db.portfolios) pf.projects = pf.projects.filter((x) => x !== gid);
        }),

      toggleStar: (gid) =>
        set((db) => {
          db.starred = db.starred.includes(gid) ? db.starred.filter((x) => x !== gid) : [...db.starred, gid];
        }),

      addProjectMember: (gid, user) =>
        set((db) => {
          const p = db.projects[gid];
          if (p && !p.members.includes(user)) p.members.push(user);
        }),

      postStatusUpdate: (gid, update) =>
        set((db) => {
          const p = db.projects[gid];
          if (!p) return;
          const u = { ...update, gid: newGid(), author: db.me, created_at: nowIso() };
          p.status_updates.unshift(u);
          p.current_status = u;
        }),

      addResource: (gid, title, url) =>
        set((db) => {
          db.projects[gid]?.resources.push({ gid: newGid(), title, url });
        }),

      postMessage: (project, title, text) =>
        set((db) => {
          db.messages.unshift({ gid: newGid(), project, author: db.me, title, text, created_at: nowIso() });
        }),

      markRead: (stories) =>
        set((db) => {
          const read = new Set(db.inbox.read);
          for (const s of stories) read.add(s);
          db.inbox.read = [...read];
        }),

      setArchived: (stories, archived) =>
        set((db) => {
          const set_ = new Set(db.inbox.archived);
          for (const s of stories) {
            if (archived) set_.add(s);
            else set_.delete(s);
          }
          db.inbox.archived = [...set_];
          if (archived) {
            const read = new Set(db.inbox.read);
            for (const s of stories) read.add(s);
            db.inbox.read = [...read];
          }
        }),

      inviteUser: (email) => {
        const existing = Object.values(get().users).find((u) => u.email.toLowerCase() === email.toLowerCase());
        if (existing) return existing.gid;
        const gid = newGid();
        set((db) => {
          const local = email.split('@')[0] ?? email;
          const name = local
            .split(/[._-]+/)
            .filter(Boolean)
            .map((w) => w[0].toUpperCase() + w.slice(1))
            .join(' ');
          const palette: ColorName[] = ['orange', 'lime', 'aqua', 'magenta', 'slate', 'yellow'];
          db.users[gid] = {
            gid,
            name: name || email,
            email,
            color: palette[Object.keys(db.users).length % palette.length],
            title: 'Invited',
          };
          const firstTeam = Object.values(db.teams)[0];
          if (firstTeam && !firstTeam.members.includes(gid)) firstTeam.members.push(gid);
        });
        return gid;
      },

      addGoal: (goal) => {
        const gid = newGid();
        set((db) => {
          db.goals.push({ ...goal, gid });
        });
        return gid;
      },

      updateGoal: (gid, patch) =>
        set((db) => {
          const g = db.goals.find((x) => x.gid === gid);
          if (g) Object.assign(g, patch);
        }),

      visitProject: (gid) =>
        set((db) => {
          if (db.recentProjects[0] === gid) return;
          db.recentProjects = [gid, ...db.recentProjects.filter((x) => x !== gid)].slice(0, 10);
        }),
    })),
    {
      name: 'tasklane-db',
      version: DB_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => {
        // Persist data only, never action functions.
        const out: Partial<Db> = {};
        for (const key of DB_KEYS) (out as Record<string, unknown>)[key] = s[key];
        return out as Db;
      },
      migrate: () => cloneSeed(),
    },
  ),
);

const DB_KEYS: (keyof Db)[] = [
  'version',
  'workspace',
  'me',
  'users',
  'teams',
  'customFields',
  'projects',
  'sections',
  'tasks',
  'stories',
  'messages',
  'goals',
  'portfolios',
  'order',
  'starred',
  'inbox',
  'recentProjects',
];

function removeFromList(db: Db, prefix: string, gid: Gid) {
  for (const key of Object.keys(db.order)) {
    if (!key.startsWith(prefix)) continue;
    db.order[key] = db.order[key].filter((x) => x !== gid);
  }
}


export const useMe = () => useStore((s) => s.users[s.me]);
