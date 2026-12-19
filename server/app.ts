import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import fastifyCookie from '@fastify/cookie';
import fastifyStatic from '@fastify/static';
import fastifyWebsocket from '@fastify/websocket';
import { existsSync } from 'node:fs';
import { buildSeed, DEMO_USERS, emptyWorkspace } from '@/data/seed';
import type { ColorName } from '@/types';
import {
  hashPassword,
  hashToken,
  isValidEmail,
  newAccountId,
  newToken,
  normalizeEmail,
  RateLimiter,
  verifyPassword,
} from './auth';
import { Hub, type Client } from './hub';
import { migrate, type Sql } from './sql';

export interface AppOptions {
  sql: Sql;
  /** Seed the demo workspace and demo accounts on first start. */
  seedDemo?: boolean;
  demoPassword?: string;
  workspaceName?: string;
  /** Expose POST /api/test/reset (end-to-end tests only). */
  allowTestReset?: boolean;
  secureCookies?: boolean;
  staticDir?: string;
  /** Public base URL used in invite links; defaults to the request's origin. */
  publicUrl?: string;
  logger?: boolean;
}

interface AccountRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: 'owner' | 'member';
}

const COOKIE = 'tl_session';
const SESSION_DAYS = 30;
const INVITE_DAYS = 14;
const PALETTE: ColorName[] = ['coral', 'purple', 'blue', 'green', 'amber', 'teal', 'indigo', 'pink', 'orange', 'lime', 'aqua', 'magenta'];

const publicUser = (a: AccountRow) => ({ gid: a.id, name: a.name, email: a.email, role: a.role });

export async function buildApp(opts: AppOptions) {
  const { sql } = opts;
  await migrate(sql);

  const workspaceName = opts.workspaceName ?? 'Tasklane';
  const initial = () => (opts.seedDemo ? buildSeed() : emptyWorkspace(workspaceName));
  const hub = await Hub.load(sql, initial);
  await seedAccounts();
  await syncMembers();

  const loginLimiter = new RateLimiter(10, 15 * 60_000);
  const signupLimiter = new RateLimiter(20, 60 * 60_000);
  // Compared against when the email is unknown, so both paths take similar time.
  const dummyHash = await hashPassword(newToken());
  const app = Fastify({ logger: opts.logger ?? false, trustProxy: true, bodyLimit: 256 * 1024 });
  await app.register(fastifyCookie);
  await app.register(fastifyWebsocket, { options: { maxPayload: 512 * 1024 } });

  app.addHook('onSend', async (_req, reply, payload) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Referrer-Policy', 'same-origin');
    reply.header('X-Frame-Options', 'DENY');
    reply.header(
      'Content-Security-Policy',
      "default-src 'self'; connect-src 'self' ws: wss:; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
    );
    return payload;
  });

  // Reject cross-site state-changing requests (the session cookie is SameSite=Lax as well).
  app.addHook('onRequest', async (req, reply) => {
    if (req.method === 'GET' || req.method === 'HEAD') return;
    if (!sameOrigin(req)) return reply.code(403).send({ error: 'Cross-origin request blocked' });
  });

  async function seedAccounts() {
    if (!opts.seedDemo) return;
    const { rows } = await sql.query<{ n: string }>('select count(*)::text as n from accounts');
    if (Number(rows[0].n) > 0) return;
    const hash = await hashPassword(opts.demoPassword ?? 'tasklane-demo');
    for (const [i, u] of DEMO_USERS.entries()) {
      await sql.query('insert into accounts (id, email, name, password_hash, role) values ($1, $2, $3, $4, $5)', [
        u.gid,
        u.email,
        u.name,
        hash,
        i === 0 ? 'owner' : 'member',
      ]);
    }
  }

  /** Every account appears as a user in the shared workspace. */
  async function syncMembers() {
    const { rows } = await sql.query<AccountRow>('select id, email, name, role from accounts order by created_at');
    rows.forEach((a, i) => {
      const existing = hub.data.users[a.id];
      if (!existing || existing.name !== a.name || existing.email !== a.email) {
        hub.ensureMember({ gid: a.id, name: a.name, email: a.email, color: existing?.color ?? PALETTE[i % PALETTE.length] });
      }
    });
  }

  function sameOrigin(req: FastifyRequest): boolean {
    const origin = req.headers.origin;
    if (!origin) return true;
    try {
      return new URL(origin).host === req.headers.host;
    } catch {
      return false;
    }
  }

  async function currentAccount(req: FastifyRequest): Promise<(AccountRow & { sessionHash: string }) | null> {
    const token = req.cookies[COOKIE];
    if (!token) return null;
    const sessionHash = hashToken(token);
    const { rows } = await sql.query<AccountRow>(
      `select a.id, a.email, a.name, a.role, a.password_hash from sessions s join accounts a on a.id = s.account_id
       where s.token_hash = $1 and s.expires_at > now()`,
      [sessionHash],
    );
    return rows[0] ? { ...rows[0], sessionHash } : null;
  }

  async function startSession(reply: FastifyReply, accountId: string) {
    const token = newToken();
    const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
    await sql.query('insert into sessions (token_hash, account_id, expires_at) values ($1, $2, $3)', [
      hashToken(token),
      accountId,
      expires.toISOString(),
    ]);
    reply.setCookie(COOKIE, token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: opts.secureCookies ?? false,
      expires,
    });
  }

  async function requireAccount(req: FastifyRequest, reply: FastifyReply) {
    const account = await currentAccount(req);
    if (!account) {
      await reply.code(401).send({ error: 'Not signed in' });
      return null;
    }
    return account;
  }

  async function accountCount(): Promise<number> {
    const { rows } = await sql.query<{ n: string }>('select count(*)::text as n from accounts');
    return Number(rows[0].n);
  }

  app.get('/healthz', async () => ({ ok: true, version: hub.version, online: hub.onlineUsers().length }));

  app.get('/api/session', async (req) => {
    const account = await currentAccount(req);
    return {
      user: account ? publicUser(account) : null,
      setupRequired: !account && (await accountCount()) === 0,
      workspaceName: hub.data.workspace.name,
    };
  });

  app.post<{ Body: { email?: unknown; password?: unknown } }>('/api/login', async (req, reply) => {
    const email = typeof req.body?.email === 'string' ? normalizeEmail(req.body.email) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const key = `${req.ip}:${email}`;
    if (loginLimiter.blocked(key)) return reply.code(429).send({ error: 'Too many attempts. Try again later.' });
    const { rows } = await sql.query<AccountRow>('select * from accounts where email = $1', [email]);
    const account = rows[0];
    const ok = account ? await verifyPassword(password, account.password_hash) : await verifyPassword(password, dummyHash);
    if (!account || !ok) {
      loginLimiter.fail(key);
      return reply.code(401).send({ error: 'Incorrect email or password' });
    }
    loginLimiter.clear(key);
    await startSession(reply, account.id);
    return { user: publicUser(account) };
  });

  app.post<{ Body: { name?: unknown; email?: unknown; password?: unknown; invite?: unknown } }>(
    '/api/signup',
    async (req, reply) => {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const email = typeof req.body?.email === 'string' ? normalizeEmail(req.body.email) : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const invite = typeof req.body?.invite === 'string' ? req.body.invite : '';
      if (signupLimiter.blocked(req.ip)) return reply.code(429).send({ error: 'Too many attempts. Try again later.' });
      signupLimiter.fail(req.ip);
      if (!name || name.length > 80) return reply.code(400).send({ error: 'Enter your name' });
      if (!isValidEmail(email)) return reply.code(400).send({ error: 'Enter a valid email address' });
      if (password.length < 8 || password.length > 200) return reply.code(400).send({ error: 'Use a password of at least 8 characters' });

      const first = (await accountCount()) === 0;
      let inviteHash: string | null = null;
      if (!first) {
        if (!invite) return reply.code(403).send({ error: 'You need an invite link to join this workspace' });
        inviteHash = hashToken(invite);
        const { rows } = await sql.query<{ email: string | null }>(
          'select email from invites where token_hash = $1 and used_at is null and expires_at > now()',
          [inviteHash],
        );
        if (!rows[0]) return reply.code(403).send({ error: 'This invite link is invalid or has expired' });
        if (rows[0].email && rows[0].email !== email) {
          return reply.code(403).send({ error: `This invite is for ${rows[0].email}` });
        }
      }
      const existing = await sql.query('select 1 from accounts where email = $1', [email]);
      if (existing.rows.length) return reply.code(409).send({ error: 'An account with this email already exists. Sign in instead.' });

      const id = newAccountId();
      const role = first ? 'owner' : 'member';
      await sql.query('insert into accounts (id, email, name, password_hash, role) values ($1, $2, $3, $4, $5)', [
        id,
        email,
        name,
        await hashPassword(password),
        role,
      ]);
      if (inviteHash) await sql.query('update invites set used_at = now() where token_hash = $1', [inviteHash]);
      const color = PALETTE[Object.keys(hub.data.users).length % PALETTE.length];
      hub.ensureMember({ gid: id, name, email, color });
      await startSession(reply, id);
      return { user: { gid: id, name, email, role } };
    },
  );

  app.post('/api/logout', async (req, reply) => {
    const token = req.cookies[COOKIE];
    if (token) {
      const sessionHash = hashToken(token);
      await sql.query('delete from sessions where token_hash = $1', [sessionHash]);
      for (const c of hub.clients) if (c.sessionHash === sessionHash) c.close(4401, 'signed out');
    }
    reply.clearCookie(COOKIE, { path: '/' });
    return { ok: true };
  });

  app.post<{ Body: { email?: unknown } }>('/api/invites', async (req, reply) => {
    const account = await requireAccount(req, reply);
    if (!account) return;
    const raw = typeof req.body?.email === 'string' ? normalizeEmail(req.body.email) : '';
    if (raw && !isValidEmail(raw)) return reply.code(400).send({ error: 'Enter a valid email address' });
    if (raw) {
      const taken = await sql.query('select 1 from accounts where email = $1', [raw]);
      if (taken.rows.length) return reply.code(409).send({ error: `${raw} is already a member` });
    }
    const token = newToken();
    const expiresAt = new Date(Date.now() + INVITE_DAYS * 86_400_000);
    await sql.query('insert into invites (token_hash, email, created_by, expires_at) values ($1, $2, $3, $4)', [
      hashToken(token),
      raw || null,
      account.id,
      expiresAt.toISOString(),
    ]);
    const base = opts.publicUrl ?? `${req.protocol}://${req.headers.host}`;
    return { url: `${base}/signup?invite=${token}`, expiresAt: expiresAt.toISOString() };
  });

  app.get<{ Params: { token: string } }>('/api/invites/:token', async (req) => {
    const { rows } = await sql.query<{ email: string | null }>(
      'select email from invites where token_hash = $1 and used_at is null and expires_at > now()',
      [hashToken(req.params.token)],
    );
    return { valid: rows.length > 0, email: rows[0]?.email ?? null };
  });

  if (opts.allowTestReset) {
    app.post('/api/test/reset', async () => {
      await sql.query('delete from sessions');
      await sql.query('delete from invites');
      await sql.query('delete from accounts');
      hub.replace(initial());
      await seedAccounts();
      await syncMembers();
      await hub.flush();
      return { ok: true };
    });
  }

  app.register(async (scope) => {
    scope.get('/ws', { websocket: true }, async (socket, req) => {
      if (!sameOrigin(req)) {
        socket.close(4403, 'forbidden');
        return;
      }
      const account = await currentAccount(req);
      if (!account) {
        socket.close(4401, 'not signed in');
        return;
      }
      const client: Client = {
        userId: account.id,
        sessionHash: account.sessionHash,
        send: (m) => {
          if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(m));
        },
        close: (code, reason) => socket.close(code, reason),
      };
      hub.clients.add(client);
      client.send(hub.snapshotFor(account.id));
      hub.broadcastPresence();

      socket.on('message', (raw) => {
        let msg: { type?: string; command?: unknown };
        try {
          msg = JSON.parse(String(raw));
        } catch {
          return;
        }
        if (msg.type !== 'cmd') return;
        const result = hub.apply(account.id, msg.command);
        if (!result.ok) client.send({ type: 'reject', commandId: result.commandId, error: result.error });
        else if ('duplicate' in result || result.patches.length === 0) client.send({ type: 'ack', commandId: result.commandId });
      });
      socket.on('close', () => {
        hub.clients.delete(client);
        hub.broadcastPresence();
      });
    });
  });

  if (opts.staticDir && existsSync(opts.staticDir)) {
    await app.register(fastifyStatic, {
      root: opts.staticDir,
      setHeaders: (res, filePath) => {
        res.setHeader('Cache-Control', filePath.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
      },
    });
    app.setNotFoundHandler((req, reply) => {
      if (req.method === 'GET' && !req.url.startsWith('/api/') && !req.url.startsWith('/ws')) {
        return reply.header('Cache-Control', 'no-cache').sendFile('index.html');
      }
      return reply.code(404).send({ error: 'Not found' });
    });
  }

  app.addHook('onClose', async () => {
    for (const c of hub.clients) c.close(1001, 'server shutting down');
    await hub.flush();
  });

  return { app, hub };
}
