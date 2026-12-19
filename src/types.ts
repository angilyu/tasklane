// Resource shapes loosely follow the public Asana REST API object model
// (workspace, user, team, project, section, task, story, custom field),
// trimmed to what a client-only demo needs.

export type Gid = string;
/** ISO calendar date, `yyyy-MM-dd`. */
export type DateOnly = string;
/** ISO timestamp. */
export type DateTime = string;

export type ColorName =
  | 'coral'
  | 'orange'
  | 'amber'
  | 'yellow'
  | 'lime'
  | 'green'
  | 'teal'
  | 'aqua'
  | 'blue'
  | 'indigo'
  | 'purple'
  | 'magenta'
  | 'pink'
  | 'slate';

export type ProjectIcon =
  | 'list'
  | 'board'
  | 'rocket'
  | 'calendar'
  | 'bug'
  | 'star'
  | 'megaphone'
  | 'code'
  | 'globe'
  | 'briefcase';

export type ProjectView =
  | 'overview'
  | 'list'
  | 'board'
  | 'timeline'
  | 'calendar'
  | 'dashboard'
  | 'messages'
  | 'files';

export interface Workspace {
  gid: Gid;
  name: string;
}

export interface User {
  gid: Gid;
  name: string;
  email: string;
  color: ColorName;
  title?: string;
}

export interface Team {
  gid: Gid;
  name: string;
  description: string;
  members: Gid[];
}

export interface EnumOption {
  gid: Gid;
  name: string;
  color: ColorName;
}

export interface CustomField {
  gid: Gid;
  name: string;
  resource_subtype: 'enum';
  enum_options: EnumOption[];
}

export type StatusColor = 'green' | 'yellow' | 'red' | 'blue';

export interface StatusUpdate {
  gid: Gid;
  color: StatusColor;
  title: string;
  text: string;
  author: Gid;
  created_at: DateTime;
}

export interface Resource {
  gid: Gid;
  title: string;
  url: string;
}

export interface Message {
  gid: Gid;
  project: Gid;
  author: Gid;
  title: string;
  text: string;
  created_at: DateTime;
}

export interface Project {
  gid: Gid;
  name: string;
  color: ColorName;
  icon: ProjectIcon;
  owner: Gid;
  members: Gid[];
  team: Gid;
  archived: boolean;
  notes: string;
  current_status: StatusUpdate | null;
  status_updates: StatusUpdate[];
  default_view: ProjectView;
  custom_field_settings: Gid[];
  sections: Gid[];
  resources: Resource[];
  created_at: DateTime;
  due_on: DateOnly | null;
}

export interface Section {
  gid: Gid;
  name: string;
  project: Gid;
}

export interface Membership {
  project: Gid;
  section: Gid;
}

export type MyTasksSection = 'recent' | 'today' | 'next_week' | 'later';

export interface Task {
  gid: Gid;
  name: string;
  notes: string;
  completed: boolean;
  completed_at: DateTime | null;
  assignee: Gid | null;
  /** Section of the assignee's "My tasks" list. */
  assignee_section: MyTasksSection;
  start_on: DateOnly | null;
  due_on: DateOnly | null;
  memberships: Membership[];
  parent: Gid | null;
  tags: string[];
  /** custom field gid -> enum option gid */
  custom_fields: Record<Gid, Gid | null>;
  followers: Gid[];
  likes: Gid[];
  /** Tasks that block this one. */
  dependencies: Gid[];
  created_by: Gid;
  created_at: DateTime;
  modified_at: DateTime;
}

export type StorySubtype =
  | 'comment_added'
  | 'added_to_task'
  | 'assigned'
  | 'unassigned'
  | 'due_date_changed'
  | 'marked_complete'
  | 'marked_incomplete'
  | 'name_changed'
  | 'notes_changed'
  | 'section_changed'
  | 'added_to_project'
  | 'removed_from_project'
  | 'enum_custom_field_changed'
  | 'subtask_added'
  | 'dependency_added'
  | 'liked'
  | 'duplicated';

export interface Story {
  gid: Gid;
  task: Gid;
  type: 'comment' | 'system';
  resource_subtype: StorySubtype;
  text: string;
  created_by: Gid;
  created_at: DateTime;
}

export interface Goal {
  gid: Gid;
  name: string;
  owner: Gid;
  due_on: DateOnly | null;
  progress: number; // 0..100
  status: StatusColor;
  team: Gid | null;
  projects: Gid[];
}

export interface Portfolio {
  gid: Gid;
  name: string;
  color: ColorName;
  owner: Gid;
  projects: Gid[];
}
