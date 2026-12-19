import type {
  CustomField,
  Gid,
  Goal,
  Message,
  Portfolio,
  Project,
  Section,
  Story,
  Task,
  Team,
  User,
  Workspace,
} from '@/types';

export const DB_VERSION = 2;

/** State that belongs to one member, such as their stars and inbox. */
export interface UserState {
  starred: Gid[];
  inbox: { read: Gid[]; archived: Gid[] };
  recentProjects: Gid[];
}

/** Everything the members of a workspace share. The server holds the authoritative copy. */
export interface WorkspaceData {
  version: number;
  workspace: Workspace;
  users: Record<Gid, User>;
  teams: Record<Gid, Team>;
  customFields: Record<Gid, CustomField>;
  projects: Record<Gid, Project>;
  sections: Record<Gid, Section>;
  tasks: Record<Gid, Task>;
  stories: Record<Gid, Story>;
  messages: Message[];
  goals: Goal[];
  portfolios: Portfolio[];
  /**
   * Ordering hints. Keys are a section gid, `sub:<task>` for subtasks, or
   * `my:<user>:<section>` for a member's My tasks sections.
   */
  order: Record<string, Gid[]>;
  userState: Record<Gid, UserState>;
}

/** The workspace as seen by one signed-in member. */
export interface Db extends WorkspaceData, UserState {
  me: Gid;
}

export function emptyUserState(): UserState {
  return { starred: [], inbox: { read: [], archived: [] }, recentProjects: [] };
}

export function myOrderKey(user: Gid, section: string): string {
  return `my:${user}:${section}`;
}
