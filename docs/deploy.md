# Deploying Tasklane to Render

Tasklane is hosted on Render the same way as Autophone: a Render **web service** built from the GitHub repo,
backed by a **Render Postgres** database.

```
browser ── HTTPS + WebSocket ──▶ tasklane (Render web service, 1 instance)
                                   │  serves the web app, /api/* and /ws
                                   ▼
                                 tasklane-db (Render Postgres)
```

## One-time setup

1. In Render, choose **New → Blueprint**, pick the `angilyu/tasklane` repository and the `main` branch. Render
   reads [`render.yaml`](../render.yaml) and proposes:
   - `tasklane`: a Node web service (Starter plan, Oregon, exactly one instance) that runs
     `npm ci --include=dev && npm run build` and then `npm start`, with a health check on `/healthz`.
   - `tasklane-db`: a Postgres 16 database (Basic 256 MB). Its connection string is passed to the service as
     `DATABASE_URL`.

   If Render can't see the repository, give the Render GitHub app access to it first (GitHub → Settings →
   Applications → Render → Repository access).
2. Apply the blueprint. The first deploy creates the tables automatically.
3. Open the service URL and choose **Set up this workspace**. The first account owns the workspace.
4. Invite teammates from the account menu (**Invite teammates**). Each invite is a one-time link that
   expires after 14 days. If you enter an email address, only that address can use it.

## Settings

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | (from `tasklane-db`) | Postgres connection string. Without it, the server uses embedded PGlite. |
| `WORKSPACE_NAME` | `Tasklane` | Name of a new workspace. |
| `NODE_ENV` | `production` | Enables secure cookies and request logging. |
| `PUBLIC_URL` | `RENDER_EXTERNAL_URL` | Base URL used in invite links. Set it if you add a custom domain. |
| `SEED_DEMO` | unset | `true` seeds the demo workspace and demo accounts on an empty database. Don't use it for a real team. |

## Operations

- **Single instance.** The service keeps the live workspace in memory and broadcasts changes to connected
  browsers, so keep `numInstances: 1` and autoscaling off. A deploy briefly disconnects everyone; browsers
  reconnect automatically and resend any unsaved edits.
- **Backups.** Everything lives in `tasklane-db`. Use Render's Postgres backups, or
  `pg_dump "$DATABASE_URL" > tasklane.sql` from a trusted machine.
- **Forgotten password.** Open the service's **Shell** in Render and run
  `npm run set-password -- someone@example.com 'a new password'`. This also signs that person out everywhere.
- **Health.** `GET /healthz` returns `{ ok, version, online }`.

## Cost

At list prices, the Starter web service and the Basic 256 MB database cost roughly $14–20 a month together.
