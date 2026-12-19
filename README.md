# Tasklane

Tasklane is an Asana-style work management web app built from scratch. It has a home page, My tasks,
projects with list, board, timeline, calendar and dashboard views, a task detail pane, an inbox and search.
It runs entirely in the browser: realistic demo data is seeded on first load and every change is saved to
`localStorage`.

> All code, styling and icons are original or come from permissively licensed open-source packages. Tasklane
> is not affiliated with or endorsed by Asana, Inc. and does not use Asana's code, assets, logos or name as
> branding. See [docs/research.md](docs/research.md) for how the design was researched.

![Home](docs/screenshots/home.png)

## Screenshots

| | |
| --- | --- |
| **My tasks** ![My tasks](docs/screenshots/my-tasks.png) | **Project list** ![Project list](docs/screenshots/project-list.png) |
| **Board** ![Board](docs/screenshots/project-board.png) | **Timeline** ![Timeline](docs/screenshots/project-timeline.png) |
| **Calendar** ![Calendar](docs/screenshots/project-calendar.png) | **Task detail pane** ![Task pane](docs/screenshots/task-pane.png) |
| **Overview and status updates** ![Overview](docs/screenshots/project-overview.png) | **Dashboard** ![Dashboard](docs/screenshots/project-dashboard.png) |
| **Inbox** ![Inbox](docs/screenshots/inbox.png) | |

## Features

- **App shell.** Dark top bar with a sidebar toggle, a **+ Create** menu (task, project, message, invite),
  global search with typeahead (Cmd/Ctrl+K) and an account menu (celebrations toggle, keyboard shortcuts,
  **Reset demo data**). Collapsible dark sidebar with Home, My tasks, Inbox (unread badge), Insights
  (Reporting, Portfolios, Goals), Starred, Projects and Teams.
- **Home.** Date and greeting, a "My week" summary (tasks completed, collaborators), and widgets for My tasks
  (Upcoming, Overdue, Completed with inline completion and task creation), Projects (with a create tile),
  People and Goals.
- **My tasks.** List, Board and Calendar tabs. Sections: Recently assigned, Do today, Do next week, Do later.
  Columns for due date, collaborators, projects and task visibility. Filter (incomplete, completed, all),
  sort (due date, alphabetical, creation date) and group (sections, due date, project).
- **Projects.** Header with icon and color picker, inline-editable name, star, status pill and a Share dialog.
  Tabs:
  - **Overview:** description, project roles, key resources, progress and status updates (On track, At risk,
    Off track, On hold).
  - **List:** collapsible and renamable sections, inline "Add task…" rows, Assignee, Due date, Priority and
    Status columns, drag to reorder and move tasks across sections, Cmd/Shift-click multi-select with bulk
    complete and delete, and add section.
  - **Board:** a column per section. Drag cards within and between columns (or use the card menu). Cards show
    the assignee, due date (red when overdue), custom field pills and subtask progress.
  - **Timeline:** Gantt-style bars from start to due date grouped by section, with a today line. Drag a bar to
    move its dates or drag its right edge to change the due date.
  - **Calendar:** a month grid. Click a day to add a task, or drag a task to reschedule it.
  - **Dashboard:** stat tiles and charts (incomplete tasks by section, completion, by assignee, by priority).
  - **Messages** and **Files** (simulated attachments).
- **Task detail pane.** Slides in from the right and is addressable by URL (`?task=<gid>`). It has a
  Mark complete toggle, an editable title, assignee, start and due dates, project and section memberships,
  dependencies, custom fields, description, subtasks you can add, complete and open, likes, followers,
  copy link, duplicate, delete, and a comments plus activity feed. System stories are written automatically
  for every change.
- **Inbox.** Activity on tasks you follow, grouped per task, with unread state, "mark all as read" and
  Archive.
- **Search.** Typeahead across tasks, projects and people, plus a results page with tabs.
- **Create project.** Blank project or a template (marketing campaign, bug tracking, product roadmap), a
  default view, a team and a color. You land on the new project.
- **Insights.** Reporting (workspace charts), Portfolios (status and progress per project) and Goals
  (editable progress and status).
- **Celebration.** An original paper-plane-and-confetti animation when you complete a task. It respects
  `prefers-reduced-motion` and can be turned off in the account menu.
- **Keyboard.** Enter in a task row creates the next task, Tab+Q opens quick add, Cmd/Ctrl+Enter completes
  the open or selected task, Cmd/Ctrl+K focuses search and Esc closes panes, menus and dialogs.
- **Responsive and accessible.** Works down to about 1024 px wide. Interactive elements have accessible
  names and roles.

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. Use **Account menu → Reset demo data** at any time to restore the seed data.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check (`tsc -b`) and build for production into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Type-check only |
| `npm test` | Run unit and component tests with Vitest |
| `npm run test:e2e` | Run the Playwright end-to-end tests (starts a dev server on port 5174) |
| `npm run screenshots` | Regenerate the images in `docs/screenshots/` |

The first time you run Playwright, install a browser with `npx playwright install chromium`.

## Architecture

- **Stack:** Vite, React 18, TypeScript (strict), React Router, Zustand (with `persist` and `immer`),
  Tailwind CSS, dnd-kit, date-fns and lucide-react. Vitest and Testing Library for unit tests, Playwright for
  end-to-end tests.
- **Code splitting:** each product surface is a lazily loaded route chunk (`src/App.tsx`), each project view
  is its own chunk (`src/pages/project/ProjectPage.tsx`), and the task pane loads on demand.
- **Data model:** `src/types.ts` follows the public Asana REST API resource shapes (workspace, user, team,
  project, section, task, story, enum custom fields and project status). `src/data/seed.ts` builds a demo
  workspace whose dates are relative to today.
- **State:** `src/store/index.ts` holds the whole workspace in one Zustand store. Actions such as
  `createTask`, `updateTask`, `applyLayout` and `addComment` keep ordering hints and followers consistent and
  record system stories. UI-only state (modals, toasts and celebrations) lives in `src/store/ui.ts`.
- **Selectors:** `src/lib/selectors.ts` derives section lists, My tasks, inbox threads and search results.
  `src/lib/viewOptions.ts` implements filter, sort and group.
- **Views:** the reusable `TaskTable`, `TaskBoard`, `TaskCalendar` and `Timeline` components live in
  `src/components/views/` and share a multi-container drag-and-drop hook (`src/hooks/useContainerDnd.ts`).
- **URLs:** `/0/home`, `/0/my-tasks/list|board|calendar`, `/0/inbox`, `/0/search?q=`,
  `/0/project/:projectId/:view`, plus `?task=<gid>` for the task pane. `/0/project/:id/:view/task/:taskId`
  redirects to the `?task=` form.

```
src/
  App.tsx              routes and lazy chunks
  types.ts             API-shaped data model
  data/seed.ts         demo workspace
  store/               Zustand stores (data and UI)
  lib/                 dates, selectors, view options, colors, templates
  hooks/               task pane routing, drag and drop
  components/          shell, pane, views, modals, fields, charts
  pages/               home, my tasks, inbox, search, insights, project views
e2e/                   Playwright tests and screenshot capture
docs/                  research notes and screenshots
```

## Originality

Tasklane recreates the information architecture and interaction patterns of a modern work management
tool. Its implementation, styles, colors, illustrations, the paper-plane celebration and the Tasklane logo
are all original. Third-party code comes only from the open-source dependencies listed in `package.json`,
all under permissive licenses (MIT or ISC).
