import { beforeEach, describe, expect, it } from 'vitest';
import { useStore } from '@/store';
import { inboxThreads, sectionTasks, subtasksOf, taskStories, unreadCount, myTasksBySection } from '@/lib/selectors';
import { buildSeed, ME } from '@/data/seed';

const s = () => useStore.getState();

beforeEach(() => {
  s().loadWorkspace(buildSeed(), ME);
});

describe('store', () => {
  it('seeds a realistic demo workspace', () => {
    expect(Object.keys(s().projects)).toHaveLength(5);
    expect(Object.values(s().tasks).length).toBeGreaterThan(40);
    expect(s().users[s().me].name).toBe('Avery Chen');
  });

  it('creates tasks in a section after a given task and records a story', () => {
    const project = s().projects.p_website;
    const section = project.sections[1];
    const first = sectionTasks(s(), section)[0];
    const gid = s().createTask({ name: 'New design task', project: project.gid, section, after: first.gid });
    const names = sectionTasks(s(), section).map((t) => t.name);
    expect(names[1]).toBe('New design task');
    expect(taskStories(s(), gid).map((st) => st.text)).toContain('created this task');
    expect(s().tasks[gid].followers).toContain(ME);
  });

  it('moves tasks across sections via layout commits and logs the move', () => {
    const project = s().projects.p_launch;
    const [backlog, progress] = project.sections;
    const task = sectionTasks(s(), backlog)[0];
    const target = [task.gid, ...sectionTasks(s(), progress).map((t) => t.gid)];
    s().applyLayout(
      { [backlog]: sectionTasks(s(), backlog).filter((t) => t.gid !== task.gid).map((t) => t.gid), [progress]: target },
      'project',
    );
    expect(sectionTasks(s(), progress)[0].gid).toBe(task.gid);
    expect(s().tasks[task.gid].memberships[0].section).toBe(progress);
    expect(taskStories(s(), task.gid).at(-1)?.text).toMatch(/moved this task from "Backlog" to "In progress"/);
  });

  it('generates system stories for assignee, dates, custom fields and completion', () => {
    const gid = s().createTask({ name: 'Story test', project: 'p_bugs' });
    s().updateTask(gid, { assignee: 'u_maya' });
    s().updateTask(gid, { start_on: '2030-01-02', due_on: '2030-01-05' });
    s().setCustomField(gid, 'cf_priority', 'opt_high');
    s().setCompleted(gid, true);
    const texts = taskStories(s(), gid).map((st) => st.text);
    expect(texts).toEqual(
      expect.arrayContaining([
        'assigned to Maya Patel',
        'changed the dates to Jan 2 – Jan 5',
        'changed Priority to High',
        'marked this task complete',
      ]),
    );
    expect(s().tasks[gid].completed_at).not.toBeNull();
    expect(s().tasks[gid].followers).toContain('u_maya');
  });

  it('keeps a due date when only a start date is set', () => {
    const gid = s().createTask({ name: 'Dates' });
    s().updateTask(gid, { start_on: '2030-03-01' });
    expect(s().tasks[gid]).toMatchObject({ start_on: null, due_on: '2030-03-01' });
  });

  it('adds subtasks in order and deletes them with their parent', () => {
    const parent = s().createTask({ name: 'Parent', project: 'p_bugs' });
    const a = s().createTask({ name: 'A', parent });
    s().createTask({ name: 'B', parent });
    expect(subtasksOf(s(), parent).map((t) => t.name)).toEqual(['A', 'B']);
    s().deleteTasks([parent]);
    expect(s().tasks[parent]).toBeUndefined();
    expect(s().tasks[a]).toBeUndefined();
    expect(Object.values(s().stories).some((st) => st.task === a)).toBe(false);
  });

  it('duplicates a task with its subtasks', () => {
    const parent = s().createTask({ name: 'Original', project: 'p_bugs' });
    s().createTask({ name: 'Child', parent });
    const copy = s().duplicateTask(parent)!;
    expect(s().tasks[copy].name).toBe('Duplicate of Original');
    expect(subtasksOf(s(), copy).map((t) => t.name)).toEqual(['Child']);
  });

  it('places tasks assigned to me into My tasks sections', () => {
    const gid = s().createTask({ name: 'Mine', assignee: ME, assignee_section: 'today' });
    expect(myTasksBySection(s()).today.map((t) => t.gid)).toContain(gid);
    s().applyLayout({ later: [gid] }, 'my');
    expect(s().tasks[gid].assignee_section).toBe('later');
  });

  it('creates a project from a template and removes it cleanly', () => {
    const gid = s().createProject({ name: 'Campaign', template: 'campaign', default_view: 'board' });
    const p = s().projects[gid];
    expect(p.default_view).toBe('board');
    expect(p.sections.map((sec) => s().sections[sec].name)).toEqual(['Strategy', 'Assets', 'Launch', 'Measure']);
    expect(sectionTasks(s(), p.sections[1])).toHaveLength(3);
    s().deleteProject(gid);
    expect(s().projects[gid]).toBeUndefined();
    expect(s().recentProjects).not.toContain(gid);
  });

  it('tracks unread inbox activity and archiving', () => {
    const before = unreadCount(s());
    expect(before).toBeGreaterThan(0);
    const thread = inboxThreads(s(), 'activity').find((t) => t.unread > 0)!;
    s().markRead(thread.stories.map((st) => st.gid));
    expect(unreadCount(s())).toBe(before - 1);
    s().setArchived(thread.stories.map((st) => st.gid), true);
    expect(inboxThreads(s(), 'activity').some((t) => t.task.gid === thread.task.gid)).toBe(false);
    expect(inboxThreads(s(), 'archive').some((t) => t.task.gid === thread.task.gid)).toBe(true);
  });

  it('posts project status updates', () => {
    s().postStatusUpdate('p_bugs', { color: 'green', title: 'Recovered', text: 'Backlog is shrinking' });
    expect(s().projects.p_bugs.current_status?.title).toBe('Recovered');
    expect(s().projects.p_bugs.status_updates[0].color).toBe('green');
  });
});
