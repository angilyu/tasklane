import { format } from 'date-fns';
import { parseDateOnly } from '@/lib/dates';
import { BLANK_SECTIONS, PROJECT_TEMPLATES } from '@/lib/templates';
import { sectionTasks, subtasksOf } from '@/lib/selectors';
import { emptyUserState, myOrderKey, type UserState, type WorkspaceData } from '@/shared/db';
import {
  arr,
  bool,
  date,
  gid,
  int,
  isGid,
  nullable,
  obj,
  oneOf,
  optional,
  record,
  str,
  type Validator,
} from '@/shared/validate';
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

/** Who is running a command, when, and how new ids are made. */
export interface Ctx {
  actor: Gid;
  now: string;
  /** Deterministic per command, so the browser and the server create identical ids. */
  id: () => Gid;
}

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
export type ProjectPatch = Partial<Pick<Project, 'name' | 'notes' | 'color' | 'icon' | 'default_view' | 'archived' | 'due_on'>>;
export type GoalInput = Omit<Goal, 'gid'>;

type D = WorkspaceData;

const fmt = (d: DateOnly) => format(parseDateOnly(d), 'MMM d');

function addStory(db: D, ctx: Ctx, task: Gid, subtype: StorySubtype, text: string, type: 'comment' | 'system' = 'system') {
  const id = ctx.id();
  db.stories[id] = { gid: id, task, type, resource_subtype: subtype, text, created_by: ctx.actor, created_at: ctx.now };
  return id;
}

function follow(task: Task, user: Gid | null | undefined) {
  if (user && !task.followers.includes(user)) task.followers.push(user);
}

function removeFromOrders(db: D, id: Gid, prefix = '') {
  for (const key of Object.keys(db.order)) {
    if (prefix && !key.startsWith(prefix)) continue;
    const i = db.order[key].indexOf(id);
    if (i >= 0) db.order[key].splice(i, 1);
  }
}

function insertOrder(db: D, key: string, id: Gid, opts: { after?: Gid | null; atStart?: boolean; index?: number }) {
  const list = (db.order[key] ??= []);
  const existing = list.indexOf(id);
  if (existing >= 0) list.splice(existing, 1);
  if (opts.index != null) list.splice(Math.min(opts.index, list.length), 0, id);
  else if (opts.atStart) list.unshift(id);
  else if (opts.after && list.includes(opts.after)) list.splice(list.indexOf(opts.after) + 1, 0, id);
  else list.push(id);
}

function normalizeSectionOrder(db: D, section: Gid) {
  db.order[section] = sectionTasks(db, section).map((t) => t.gid);
}

function dateStory(t: Task): string {
  if (!t.due_on && !t.start_on) return 'removed the due date';
  if (t.start_on && t.due_on && t.start_on !== t.due_on) return `changed the dates to ${fmt(t.start_on)} – ${fmt(t.due_on)}`;
  return `changed the due date to ${fmt((t.due_on ?? t.start_on)!)}`;
}

function userState(db: D, user: Gid): UserState {
  return (db.userState[user] ??= emptyUserState());
}

function has<T>(rec: Record<string, T>, key: unknown): key is string {
  return isGid(key) && Object.prototype.hasOwnProperty.call(rec, key);
}

function blankTask(ctx: Ctx, id: Gid, name: string): Task {
  return {
    gid: id,
    name,
    notes: '',
    completed: false,
    completed_at: null,
    assignee: null,
    assignee_section: 'recent',
    start_on: null,
    due_on: null,
    memberships: [],
    parent: null,
    tags: [],
    custom_fields: {},
    followers: [ctx.actor],
    likes: [],
    dependencies: [],
    created_by: ctx.actor,
    created_at: ctx.now,
    modified_at: ctx.now,
  };
}

function setAssignee(db: D, ctx: Ctx, t: Task, assignee: Gid | null) {
  if (t.assignee) removeFromOrders(db, t.gid, `my:${t.assignee}:`);
  t.assignee = assignee;
  if (assignee) {
    t.assignee_section = 'recent';
    follow(t, assignee);
    insertOrder(db, myOrderKey(assignee, 'recent'), t.gid, { atStart: true });
    addStory(db, ctx, t.gid, 'assigned', `assigned to ${db.users[assignee]?.name ?? 'someone'}`);
  } else {
    addStory(db, ctx, t.gid, 'unassigned', 'unassigned this task');
  }
}

/**
 * Every change to a workspace is one of these commands. Each takes the draft
 * workspace and a context, mutates the draft and may return a value.
 */
export const commands = {
  createTask(db: D, ctx: Ctx, input: NewTaskInput): Gid {
    const id = ctx.id();
    const parent = input.parent && has(db.tasks, input.parent) ? input.parent : null;
    let section = input.section && has(db.sections, input.section) ? input.section : null;
    if (!section && input.project && has(db.projects, input.project)) section = db.projects[input.project].sections[0] ?? null;
    const project = section ? db.sections[section].project : null;
    const assignee = input.assignee && has(db.users, input.assignee) ? input.assignee : null;
    const t = blankTask(ctx, id, input.name);
    t.notes = input.notes ?? '';
    t.assignee = assignee;
    t.assignee_section = input.assignee_section ?? 'recent';
    t.start_on = input.start_on ?? null;
    t.due_on = input.due_on ?? null;
    t.memberships = project && section && !parent ? [{ project, section }] : [];
    t.parent = parent;
    for (const [f, o] of Object.entries(input.custom_fields ?? {})) if (has(db.customFields, f)) t.custom_fields[f] = o;
    follow(t, assignee);
    db.tasks[id] = t;
    addStory(db, ctx, id, 'added_to_task', 'created this task');
    if (assignee && assignee !== ctx.actor) addStory(db, ctx, id, 'assigned', `assigned to ${db.users[assignee].name}`);
    if (parent) {
      insertOrder(db, `sub:${parent}`, id, { after: input.after, atStart: input.atStart });
      addStory(db, ctx, parent, 'subtask_added', `added subtask "${t.name}"`);
    } else if (section) {
      insertOrder(db, section, id, { after: input.after, atStart: input.atStart });
    }
    if (assignee) insertOrder(db, myOrderKey(assignee, t.assignee_section), id, { after: input.after, atStart: input.atStart });
    return id;
  },

  updateTask(db: D, ctx: Ctx, id: Gid, patch: TaskPatch): void {
    if (!has(db.tasks, id)) return;
    const t = db.tasks[id];
    if (patch.name !== undefined && patch.name !== t.name) {
      const hadName = t.name.trim().length > 0;
      t.name = patch.name;
      if (hadName) addStory(db, ctx, id, 'name_changed', `changed the name to "${patch.name}"`);
    }
    if (patch.notes !== undefined && patch.notes !== t.notes) {
      t.notes = patch.notes;
      addStory(db, ctx, id, 'notes_changed', 'changed the description');
    }
    if (patch.assignee !== undefined && patch.assignee !== t.assignee) {
      if (patch.assignee === null || has(db.users, patch.assignee)) setAssignee(db, ctx, t, patch.assignee);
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
    if (datesChanged) addStory(db, ctx, id, 'due_date_changed', dateStory(t));
    if (patch.assignee_section !== undefined && patch.assignee_section !== t.assignee_section) {
      t.assignee_section = patch.assignee_section;
      if (t.assignee) {
        removeFromOrders(db, id, `my:${t.assignee}:`);
        insertOrder(db, myOrderKey(t.assignee, patch.assignee_section), id, {});
      }
    }
    t.modified_at = ctx.now;
  },

  setCustomField(db: D, ctx: Ctx, id: Gid, field: Gid, option: Gid | null): void {
    if (!has(db.tasks, id) || !has(db.customFields, field)) return;
    const t = db.tasks[id];
    const f = db.customFields[field];
    if ((t.custom_fields[field] ?? null) === option) return;
    const opt = f.enum_options.find((o) => o.gid === option);
    if (option !== null && !opt) return;
    t.custom_fields[field] = option;
    addStory(db, ctx, id, 'enum_custom_field_changed', opt ? `changed ${f.name} to ${opt.name}` : `cleared ${f.name}`);
    t.modified_at = ctx.now;
  },

  setCompleted(db: D, ctx: Ctx, id: Gid, completed: boolean): void {
    if (!has(db.tasks, id)) return;
    const t = db.tasks[id];
    if (t.completed === completed) return;
    t.completed = completed;
    t.completed_at = completed ? ctx.now : null;
    t.modified_at = ctx.now;
    addStory(
      db,
      ctx,
      id,
      completed ? 'marked_complete' : 'marked_incomplete',
      completed ? 'marked this task complete' : 'marked this task incomplete',
    );
  },

  deleteTasks(db: D, _ctx: Ctx, ids: Gid[]): void {
    const queue = ids.filter((id) => has(db.tasks, id));
    while (queue.length) {
      const id = queue.pop()!;
      if (!has(db.tasks, id)) continue;
      for (const sub of Object.values(db.tasks)) if (sub.parent === id) queue.push(sub.gid);
      delete db.tasks[id];
      removeFromOrders(db, id);
      delete db.order[`sub:${id}`];
      for (const s of Object.values(db.stories)) if (s.task === id) delete db.stories[s.gid];
      for (const t of Object.values(db.tasks)) {
        const i = t.dependencies.indexOf(id);
        if (i >= 0) t.dependencies.splice(i, 1);
      }
    }
  },

  duplicateTask(db: D, ctx: Ctx, id: Gid): Gid | null {
    if (!has(db.tasks, id)) return null;
    const src = db.tasks[id];
    const copy = ctx.id();
    const t: Task = {
      ...(JSON.parse(JSON.stringify(src)) as Task),
      gid: copy,
      name: `Duplicate of ${src.name}`,
      completed: false,
      completed_at: null,
      likes: [],
      followers: [ctx.actor],
      created_by: ctx.actor,
      created_at: ctx.now,
      modified_at: ctx.now,
    };
    follow(t, t.assignee);
    db.tasks[copy] = t;
    for (const m of t.memberships) insertOrder(db, m.section, copy, { after: id });
    if (t.parent) insertOrder(db, `sub:${t.parent}`, copy, { after: id });
    if (t.assignee) insertOrder(db, myOrderKey(t.assignee, t.assignee_section), copy, { after: id });
    addStory(db, ctx, copy, 'duplicated', `duplicated this task from "${src.name}"`);
    for (const sub of subtasksOf(db, id)) {
      const subId = ctx.id();
      db.tasks[subId] = {
        ...(JSON.parse(JSON.stringify(sub)) as Task),
        gid: subId,
        parent: copy,
        completed: false,
        completed_at: null,
        created_at: ctx.now,
      };
      insertOrder(db, `sub:${copy}`, subId, {});
    }
    return copy;
  },

  moveTask(db: D, ctx: Ctx, id: Gid, project: Gid, section: Gid, index?: number): void {
    if (!has(db.tasks, id) || !has(db.sections, section) || db.sections[section].project !== project) return;
    const t = db.tasks[id];
    const m = t.memberships.find((x) => x.project === project);
    const from = m?.section;
    if (m) m.section = section;
    else t.memberships.push({ project, section });
    if (from) db.order[from] = (db.order[from] ?? []).filter((x) => x !== id);
    normalizeSectionOrder(db, section);
    insertOrder(db, section, id, { index: index ?? db.order[section].length });
    if (from && from !== section) {
      addStory(
        db,
        ctx,
        id,
        'section_changed',
        `moved this task from "${db.sections[from]?.name}" to "${db.sections[section].name}" in ${db.projects[project]?.name}`,
      );
    }
  },

  /** Commit a drag-and-drop result: container id -> ordered task ids. */
  applyLayout(db: D, ctx: Ctx, layout: Record<string, Gid[]>, kind: 'project' | 'my'): void {
    for (const [container, ids] of Object.entries(layout)) {
      if (kind === 'my') {
        if (!['recent', 'today', 'next_week', 'later'].includes(container)) continue;
        const section = container as MyTasksSection;
        const mine = ids.filter((x) => has(db.tasks, x) && db.tasks[x].assignee === ctx.actor);
        for (const x of mine) db.tasks[x].assignee_section = section;
        db.order[myOrderKey(ctx.actor, section)] = mine;
      } else {
        if (!has(db.sections, container)) continue;
        const section = db.sections[container];
        const valid = ids.filter((x) => has(db.tasks, x));
        for (const x of valid) {
          const t = db.tasks[x];
          const m = t.memberships.find((mm) => mm.project === section.project);
          if (m && m.section !== container) {
            const fromName = db.sections[m.section]?.name;
            m.section = container;
            addStory(
              db,
              ctx,
              x,
              'section_changed',
              `moved this task from "${fromName}" to "${section.name}" in ${db.projects[section.project]?.name}`,
            );
          }
        }
        db.order[container] = valid;
      }
    }
  },

  addToProject(db: D, ctx: Ctx, id: Gid, project: Gid): void {
    if (!has(db.tasks, id) || !has(db.projects, project)) return;
    const t = db.tasks[id];
    const p = db.projects[project];
    if (t.parent || t.memberships.some((m) => m.project === project) || !p.sections[0]) return;
    t.memberships.push({ project, section: p.sections[0] });
    insertOrder(db, p.sections[0], id, {});
    addStory(db, ctx, id, 'added_to_project', `added this task to ${p.name}`);
  },

  removeFromProject(db: D, ctx: Ctx, id: Gid, project: Gid): void {
    if (!has(db.tasks, id)) return;
    const t = db.tasks[id];
    const m = t.memberships.find((x) => x.project === project);
    if (!m) return;
    t.memberships = t.memberships.filter((x) => x.project !== project);
    db.order[m.section] = (db.order[m.section] ?? []).filter((x) => x !== id);
    addStory(db, ctx, id, 'removed_from_project', `removed this task from ${db.projects[project]?.name}`);
  },

  addDependency(db: D, ctx: Ctx, id: Gid, dep: Gid): void {
    if (!has(db.tasks, id) || !has(db.tasks, dep) || id === dep) return;
    const t = db.tasks[id];
    if (t.dependencies.includes(dep)) return;
    t.dependencies.push(dep);
    addStory(db, ctx, id, 'dependency_added', `marked this task as blocked by "${db.tasks[dep].name}"`);
  },

  removeDependency(db: D, _ctx: Ctx, id: Gid, dep: Gid): void {
    if (has(db.tasks, id)) db.tasks[id].dependencies = db.tasks[id].dependencies.filter((d) => d !== dep);
  },

  toggleLike(db: D, ctx: Ctx, id: Gid): void {
    if (!has(db.tasks, id)) return;
    const likes = db.tasks[id].likes;
    const i = likes.indexOf(ctx.actor);
    if (i >= 0) likes.splice(i, 1);
    else likes.push(ctx.actor);
  },

  toggleFollow(db: D, ctx: Ctx, id: Gid, user?: Gid): void {
    if (!has(db.tasks, id)) return;
    const who = user ?? ctx.actor;
    if (!has(db.users, who)) return;
    const followers = db.tasks[id].followers;
    const i = followers.indexOf(who);
    if (i >= 0) followers.splice(i, 1);
    else followers.push(who);
  },

  addComment(db: D, ctx: Ctx, id: Gid, text: string): void {
    if (!has(db.tasks, id) || !text.trim()) return;
    addStory(db, ctx, id, 'comment_added', text.trim(), 'comment');
    follow(db.tasks[id], ctx.actor);
  },

  addSection(db: D, ctx: Ctx, project: Gid, name: string, index?: number): Gid {
    const id = ctx.id();
    if (!has(db.projects, project)) return id;
    const p = db.projects[project];
    db.sections[id] = { gid: id, name, project };
    db.order[id] = [];
    if (index == null) p.sections.push(id);
    else p.sections.splice(index, 0, id);
    return id;
  },

  renameSection(db: D, _ctx: Ctx, id: Gid, name: string): void {
    if (has(db.sections, id) && name.trim()) db.sections[id].name = name.trim();
  },

  deleteSection(db: D, _ctx: Ctx, id: Gid): void {
    if (!has(db.sections, id)) return;
    const s = db.sections[id];
    const p = db.projects[s.project];
    const remaining = p.sections.filter((x) => x !== id);
    if (remaining.length === 0) return;
    const target = remaining[0];
    for (const t of sectionTasks(db, id)) {
      const m = t.memberships.find((x) => x.section === id);
      if (m) m.section = target;
      (db.order[target] ??= []).push(t.gid);
    }
    p.sections = remaining;
    delete db.sections[id];
    delete db.order[id];
  },

  createProject(db: D, ctx: Ctx, input: NewProjectInput): Gid {
    const id = ctx.id();
    const template = PROJECT_TEMPLATES.find((t) => t.id === input.template);
    const sections = template?.sections ?? BLANK_SECTIONS;
    const team = input.team && has(db.teams, input.team) ? input.team : Object.keys(db.teams)[0] ?? '';
    const p: Project = {
      gid: id,
      name: input.name.trim() || 'Untitled project',
      color: input.color ?? template?.color ?? 'coral',
      icon: input.icon ?? template?.icon ?? 'list',
      owner: ctx.actor,
      members: [ctx.actor],
      team,
      archived: false,
      notes: input.notes ?? template?.description ?? '',
      current_status: null,
      status_updates: [],
      default_view: input.default_view ?? 'list',
      custom_field_settings: Object.keys(db.customFields),
      sections: [],
      resources: [],
      created_at: ctx.now,
      due_on: null,
    };
    db.projects[id] = p;
    for (const sec of sections) {
      const sg = ctx.id();
      db.sections[sg] = { gid: sg, name: sec.name, project: id };
      db.order[sg] = [];
      p.sections.push(sg);
      for (const name of sec.tasks) {
        const tg = ctx.id();
        const t = blankTask(ctx, tg, name);
        t.memberships = [{ project: id, section: sg }];
        db.tasks[tg] = t;
        db.order[sg].push(tg);
        addStory(db, ctx, tg, 'added_to_task', 'created this task');
      }
    }
    const us = userState(db, ctx.actor);
    us.recentProjects = [id, ...us.recentProjects.filter((x) => x !== id)].slice(0, 10);
    return id;
  },

  updateProject(db: D, _ctx: Ctx, id: Gid, patch: ProjectPatch): void {
    if (has(db.projects, id)) Object.assign(db.projects[id], patch);
  },

  deleteProject(db: D, _ctx: Ctx, id: Gid): void {
    if (!has(db.projects, id)) return;
    const p = db.projects[id];
    for (const t of Object.values(db.tasks)) {
      if (t.memberships.some((m) => m.project === id)) t.memberships = t.memberships.filter((m) => m.project !== id);
    }
    for (const s of p.sections) {
      delete db.sections[s];
      delete db.order[s];
    }
    delete db.projects[id];
    for (const us of Object.values(db.userState)) {
      us.starred = us.starred.filter((x) => x !== id);
      us.recentProjects = us.recentProjects.filter((x) => x !== id);
    }
    for (const pf of db.portfolios) pf.projects = pf.projects.filter((x) => x !== id);
  },

  toggleStar(db: D, ctx: Ctx, id: Gid): void {
    const us = userState(db, ctx.actor);
    us.starred = us.starred.includes(id) ? us.starred.filter((x) => x !== id) : [...us.starred, id];
  },

  addProjectMember(db: D, _ctx: Ctx, id: Gid, user: Gid): void {
    if (has(db.projects, id) && has(db.users, user) && !db.projects[id].members.includes(user)) db.projects[id].members.push(user);
  },

  postStatusUpdate(db: D, ctx: Ctx, id: Gid, update: { color: StatusColor; title: string; text: string }): void {
    if (!has(db.projects, id)) return;
    const p = db.projects[id];
    const u = { ...update, gid: ctx.id(), author: ctx.actor, created_at: ctx.now };
    p.status_updates.unshift(u);
    p.current_status = u;
  },

  addResource(db: D, ctx: Ctx, id: Gid, title: string, url: string): void {
    if (has(db.projects, id)) db.projects[id].resources.push({ gid: ctx.id(), title, url });
  },

  postMessage(db: D, ctx: Ctx, project: Gid, title: string, text: string): void {
    if (!has(db.projects, project)) return;
    db.messages.unshift({ gid: ctx.id(), project, author: ctx.actor, title, text, created_at: ctx.now });
  },

  markRead(db: D, ctx: Ctx, stories: Gid[]): void {
    const us = userState(db, ctx.actor);
    const read = new Set(us.inbox.read);
    for (const s of stories) if (has(db.stories, s)) read.add(s);
    us.inbox.read = [...read].filter((s) => has(db.stories, s));
  },

  setArchived(db: D, ctx: Ctx, stories: Gid[], archived: boolean): void {
    const us = userState(db, ctx.actor);
    const set = new Set(us.inbox.archived);
    for (const s of stories) {
      if (archived && has(db.stories, s)) set.add(s);
      else set.delete(s);
    }
    us.inbox.archived = [...set].filter((s) => has(db.stories, s));
    if (archived) commands.markRead(db, ctx, stories);
  },

  addGoal(db: D, ctx: Ctx, goal: GoalInput): Gid {
    const id = ctx.id();
    db.goals.push({ ...goal, gid: id });
    return id;
  },

  updateGoal(db: D, _ctx: Ctx, id: Gid, patch: Partial<GoalInput>): void {
    const g = db.goals.find((x) => x.gid === id);
    if (g) Object.assign(g, patch);
  },

  visitProject(db: D, ctx: Ctx, id: Gid): void {
    if (!has(db.projects, id)) return;
    const us = userState(db, ctx.actor);
    if (us.recentProjects[0] === id) return;
    us.recentProjects = [id, ...us.recentProjects.filter((x) => x !== id)].slice(0, 10);
  },
};

export type Commands = typeof commands;
export type CommandName = keyof Commands;
export type CommandArgs<N extends CommandName> = Commands[N] extends (db: D, ctx: Ctx, ...args: infer A) => unknown ? A : never;
export type CommandResult<N extends CommandName> = ReturnType<Commands[N]>;

export interface Command<N extends CommandName = CommandName> {
  id: string;
  name: N;
  args: CommandArgs<N>;
}

/** Ids derived from the command id, so replaying a command anywhere yields the same ids. */
export function makeCtx(actor: Gid, commandId: string, now: string, isTaken?: (id: string) => boolean): Ctx {
  let n = 0;
  return {
    actor,
    now,
    id: () => {
      const id = `${commandId}-${(n++).toString(36)}`;
      if (isTaken?.(id)) throw new Error('id collision');
      return id;
    },
  };
}

export function runCommand<N extends CommandName>(db: D, ctx: Ctx, name: N, args: CommandArgs<N>): CommandResult<N> {
  const fn = commands[name] as unknown as (db: D, ctx: Ctx, ...a: unknown[]) => CommandResult<N>;
  return fn(db, ctx, ...(args as unknown[]));
}

// Argument specs, checked by the server before running a client's command.
const COLORS = [
  'coral', 'orange', 'amber', 'yellow', 'lime', 'green', 'teal', 'aqua', 'blue', 'indigo', 'purple', 'magenta', 'pink', 'slate',
] as const;
const ICONS = ['list', 'board', 'rocket', 'calendar', 'bug', 'star', 'megaphone', 'code', 'globe', 'briefcase'] as const;
const VIEWS = ['overview', 'list', 'board', 'timeline', 'calendar', 'dashboard', 'messages', 'files'] as const;
const MY = ['recent', 'today', 'next_week', 'later'] as const;
const STATUS = ['green', 'yellow', 'red', 'blue'] as const;

const name = str(500, 0);
const ids = arr(gid, 500);
const statusUpdate = obj({ color: oneOf(STATUS), title: str(200), text: str(5000) });
const goalFields = {
  name: str(300, 1),
  owner: gid,
  due_on: nullable(date),
  progress: int(0, 100),
  status: oneOf(STATUS),
  team: nullable(gid),
  projects: arr(gid, 100),
};

export const commandSpecs: Record<CommandName, Validator[]> = {
  createTask: [
    obj({
      name,
      project: optional(nullable(gid)),
      section: optional(nullable(gid)),
      assignee: optional(nullable(gid)),
      due_on: optional(nullable(date)),
      start_on: optional(nullable(date)),
      parent: optional(nullable(gid)),
      notes: optional(str(20000)),
      assignee_section: optional(oneOf(MY)),
      after: optional(nullable(gid)),
      atStart: optional(bool),
      custom_fields: optional(record(nullable(gid), undefined, 20)),
    }),
  ],
  updateTask: [
    gid,
    obj({
      name: optional(name),
      notes: optional(str(20000)),
      assignee: optional(nullable(gid)),
      start_on: optional(nullable(date)),
      due_on: optional(nullable(date)),
      assignee_section: optional(oneOf(MY)),
    }),
  ],
  setCustomField: [gid, gid, nullable(gid)],
  setCompleted: [gid, bool],
  deleteTasks: [ids],
  duplicateTask: [gid],
  moveTask: [gid, gid, gid, optional(int(0, 100_000))],
  applyLayout: [record(ids, undefined, 50), oneOf(['project', 'my'])],
  addToProject: [gid, gid],
  removeFromProject: [gid, gid],
  addDependency: [gid, gid],
  removeDependency: [gid, gid],
  toggleLike: [gid],
  toggleFollow: [gid, optional(gid)],
  addComment: [gid, str(20000, 1)],
  addSection: [gid, str(200, 1), optional(int(0, 1000))],
  renameSection: [gid, str(200, 1)],
  deleteSection: [gid],
  createProject: [
    obj({
      name: str(200),
      team: optional(gid),
      color: optional(oneOf(COLORS)),
      icon: optional(oneOf(ICONS)),
      template: optional(nullable(str(50))),
      default_view: optional(oneOf(VIEWS)),
      notes: optional(str(20000)),
    }),
  ],
  updateProject: [
    gid,
    obj({
      name: optional(str(200, 1)),
      notes: optional(str(20000)),
      color: optional(oneOf(COLORS)),
      icon: optional(oneOf(ICONS)),
      default_view: optional(oneOf(VIEWS)),
      archived: optional(bool),
      due_on: optional(nullable(date)),
    }),
  ],
  deleteProject: [gid],
  toggleStar: [gid],
  addProjectMember: [gid, gid],
  postStatusUpdate: [gid, statusUpdate],
  addResource: [gid, str(200, 1), (v, p) => {
    str(2000, 1)(v, p);
    if (!/^https?:\/\//i.test(v as string)) throw new Error(`${p}: expected an http(s) URL`);
  }],
  postMessage: [gid, str(300, 1), str(20000)],
  markRead: [ids],
  setArchived: [ids, bool],
  addGoal: [obj(goalFields)],
  updateGoal: [gid, obj(Object.fromEntries(Object.entries(goalFields).map(([k, v]) => [k, optional(v)])))],
  visitProject: [gid],
};
