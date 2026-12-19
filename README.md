# Tasklane

Tasklane is a collaborative, Asana-style work management web app built from scratch for small teams (around
10 people). It has a home page, My tasks, projects with list, board, timeline, calendar and dashboard views, a
task detail pane, an inbox and search. Teammates sign in with their own accounts, and every change appears
live for everyone in the workspace.

**Live:** <https://tasklane-yaa3.onrender.com> (hosted on Render; see [docs/deploy.md](docs/deploy.md)).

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
| **Inbox** ![Inbox](docs/screenshots/inbox.png) | **Live collaboration** (Maya, top right, is online) ![Collaboration](docs/screenshots/collaboration.png) |
| **Sign in** ![Sign in](docs/screenshots/sign-in.png) | |

## Features

- **Team collaboration.** Email and password accounts. The first person to sign up creates the workspace;
  everyone else joins through a one-time invite link (Account menu → Invite teammates). Changes, comments,
  assignments and Inbox notifications sync live over WebSockets, avatars in the top bar show who is online,
  and edits made while briefly offline are sent when the connection comes back.
- **App shell.** Dark top bar with a sidebar toggle, a **+ Create** menu (task, project, message, invite),
  global search with typeahead (Cmd/Ctrl+K) and an account menu (invite teammates, celebrations toggle,
  keyboard shortcuts, log out). Collapsible dark sidebar with Home, My tasks, Inbox (unread badge), Insights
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

This starts the API server on port 3001 and the Vite dev server on <http://localhost:5173>. Locally, data is
stored in an embedded PGlite database under `.data/`, seeded with a demo workspace. Sign in as any demo user,
for example `avery@tasklane.dev` or `maya@tasklane.dev`, with the password `tasklane-demo`. Open a second
browser profile as another user to see live collaboration. Set `SEED_DEMO=false` to start from an empty
workspace instead.

## Deploying

Tasklane deploys to [Render](https://render.com) with the blueprint in [`render.yaml`](render.yaml): one Node
web service (the app, API and WebSockets) and one Render Postgres database. See [docs/deploy.md](docs/deploy.md)
for the steps, settings and operations such as resetting a password.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the API server (with reload) and the Vite dev server |
| `npm run build` | Type-check, build the web app into `dist/` and bundle the server into `dist-server/` |
| `npm start` | Run the production server (serves `dist/`, the API and WebSockets on `$PORT`) |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Type-check only |
| `npm test` | Run unit, component and server tests with Vitest |
| `npm run test:e2e` | Build, start a test server and run the Playwright end-to-end tests |
| `npm run screenshots` | Regenerate the images in `docs/screenshots/` |
| `npm run set-password -- <email> <password>` | Reset a member's password (run on the server) |

The first time you run Playwright, install a browser with `npx playwright install chromium`.

## Architecture

- **Stack:** Vite, React 18, TypeScript (strict), React Router, Zustand, Immer, Tailwind CSS, dnd-kit, date-fns
  and lucide-react in the browser. Fastify, `@fastify/websocket` and Postgres (`pg`) on the server, with PGlite
  for local development and tests. Vitest, Testing Library and Playwright for tests.
- **Shared commands:** every change is a named command in `src/shared/commands.ts`, such as `createTask`,
  `updateTask`, `applyLayout` or `addComment`. Commands are pure functions of the workspace data and the acting
  user. They keep ordering hints and followers consistent and record system stories.
- **Sync model:** the browser applies a command immediately (optimistic update) and sends it over the
  WebSocket. The server (`server/hub.ts`) validates the arguments (`commandSpecs`), runs the same command on
  its authoritative copy with Immer, and broadcasts the resulting patches to every connected member. Each
  browser keeps the last confirmed state plus its unconfirmed commands and replays them on top of incoming
  patches. New ids are derived from the command id, so the browser and the server create identical ids.
  Duplicate commands are acknowledged and ignored, and rejected ones are rolled back with a message.
- **Persistence:** the workspace is one JSONB document in Postgres (`workspace_state`), written after every
  change. Accounts, sessions (hashed tokens in an HttpOnly cookie) and invites have their own tables. The
  server holds the live document in memory, so it runs as a single instance, which is plenty for a team of
  about 10.
- **Per-member state:** stars, recent projects, Inbox read and archived state and the My tasks order are
  stored per member (`userState`, `my:<user>:<section>`).
- **Code splitting:** each product surface is a lazily loaded route chunk (`src/App.tsx`), each project view
  is its own chunk, and the task pane loads on demand.
- **Data model:** `src/types.ts` follows the public Asana REST API resource shapes (workspace, user, team,
  project, section, task, story, enum custom fields and project status).
- **URLs:** `/login`, `/signup?invite=`, `/0/home`, `/0/my-tasks/list|board|calendar`, `/0/inbox`,
  `/0/search?q=`, `/0/project/:projectId/:view`, plus `?task=<gid>` for the task pane.

```
server/                Fastify app, auth, workspace hub, database
src/
  App.tsx              routes and lazy chunks
  types.ts             API-shaped data model
  shared/              commands, validation and types shared with the server
  data/seed.ts         demo and empty workspaces
  store/               Zustand stores (synced workspace and UI)
  lib/                 dates, selectors, view options, colors, templates
  hooks/               task pane routing, drag and drop
  pages/auth/          sign-in and sign-up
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
