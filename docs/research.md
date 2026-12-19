# Research notes

These notes record how the Tasklane design was informed. No Asana source code, styles, assets, logos or
illustrations were copied; everything in this repository is original or comes from permissively licensed
open-source packages.

## Tooling: REA

[REA](https://github.com/morluto/rea) (`npx rea-agents`, MIT licensed) is a reverse-engineering assistant
that attaches to a running Chrome over the DevTools Protocol and inventories what a page loads. It was used
through its CLI only (without running `rea-agents setup`) and strictly read-only against an already open
Asana tab:

- It listed scripts, network requests and the DOM of the visible page.
- The Asana account was sitting on the first-run "Welcome to Asana / Get started" screen. Continuing would
  have accepted Asana's Terms of Service on the account owner's behalf, so the onboarding was **not**
  clicked and the signed-in product UI was not observed directly.

## What the inventory showed

- **Bundling.** The web app ships one very large main bundle (~50 MB uncompressed `bundle.js`) plus a set of
  route-level lazy chunks.
- **Product surface.** The lazy chunk names map closely onto the product areas: a customizable home page,
  the task detail pane, "pot" lists (the project list and board views), the inbox, a search results grid,
  workload, timesheets, a workflow/rules canvas, portfolios, meetings, project templates, and goals and
  reporting dashboards.

Tasklane mirrors that architecture: `src/App.tsx` lazy-loads one chunk per surface (home, my tasks, inbox,
search, project, reporting, portfolios, goals, team), the project page lazy-loads one chunk per view, and the
task pane is its own chunk. `npm run build` shows the resulting split.

## Data model

Because the signed-in UI was not available, the data model follows Asana's **public REST API**
documentation (<https://developers.asana.com/reference>) rather than anything observed in the private app:

| Resource | Fields used in Tasklane |
| --- | --- |
| Workspace | `gid`, `name` |
| User | `gid`, `name`, `email` (plus a display color) |
| Team | `gid`, `name`, `description`, members |
| Project | `gid`, `name`, `color`, `icon`, `owner`, `members`, `archived`, `notes`, `current_status`, `default_view`, `custom_field_settings`, `due_on` |
| Section | `gid`, `name`, `project` |
| Task | `gid`, `name`, `notes`, `completed`, `completed_at`, `assignee`, `assignee_section`, `start_on`, `due_on`, `memberships[{project, section}]`, `parent`, `tags`, `custom_fields`, `followers`, `likes`, `dependencies` |
| Story | `gid`, `type` (`comment` or `system`), `resource_subtype`, `text`, `created_by`, `created_at` |
| Custom field | enum fields: **Priority** (Low, Medium, High) and **Status** (On track, At risk, Off track) |
| Project status | `color` (green, yellow, red, blue), `title`, `text`, `author`, `created_at` |

Subtasks are tasks with a `parent`. Task order inside a section is kept as an ordering hint per section,
so moving and reordering never loses a task even if the hint is stale.

## Interaction model

From the public product and its documentation, the interactions reproduced are: a dark sidebar and top bar
with a global "Create" menu and search, a home page with a greeting and widgets, "My tasks" with
assignee sections, project tabs (overview, list, board, timeline, calendar, dashboard, messages, files), a
right-hand task detail pane addressable by URL, an inbox of activity on followed tasks, and keyboard
shortcuts such as Tab+Q, Cmd/Ctrl+Enter and Esc.
