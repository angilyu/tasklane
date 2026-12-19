// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import type { AddressInfo } from 'node:net';
import { buildApp } from './app';
import { openDatabase, type Sql } from './sql';
import { Hub } from './hub';
import { emptyWorkspace } from '@/data/seed';

let sql: Sql;
let app: Awaited<ReturnType<typeof buildApp>>['app'];
let hub: Hub;
let base: string;

async function start(seedDemo = false) {
  ({ app, hub } = await buildApp({ sql, seedDemo, demoPassword: 'demo-password' }));
  await app.listen({ port: 0, host: '127.0.0.1' });
  base = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;
}

async function post(path: string, body: unknown, cookie?: string) {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
  return { res, data: (await res.json()) as Record<string, unknown>, cookie: res.headers.get('set-cookie')?.split(';')[0] };
}

type Msg = { type: string; [k: string]: unknown };

function connect(cookie: string) {
  const ws = new WebSocket(base.replace('http', 'ws') + '/ws', { headers: { cookie } });
  const messages: Msg[] = [];
  const waiters: { pred: (m: Msg) => boolean; resolve: (m: Msg) => void }[] = [];
  ws.on('message', (raw) => {
    const m = JSON.parse(String(raw)) as Msg;
    messages.push(m);
    for (const w of [...waiters]) if (w.pred(m)) {
      waiters.splice(waiters.indexOf(w), 1);
      w.resolve(m);
    }
  });
  const next = (pred: (m: Msg) => boolean) =>
    new Promise<Msg>((resolve, reject) => {
      const found = messages.find(pred);
      if (found) return resolve(found);
      waiters.push({ pred, resolve });
      setTimeout(() => reject(new Error('timed out waiting for message')), 3000);
    });
  const send = (command: unknown) => ws.send(JSON.stringify({ type: 'cmd', command }));
  return { ws, messages, next, send };
}

beforeEach(async () => {
  sql = await openDatabase({ pgliteDir: 'memory' });
});

afterEach(async () => {
  await app?.close();
  await sql.close();
});

describe('accounts and invites', () => {
  it('lets the first person create the workspace and requires invites after that', async () => {
    await start();
    const session = await (await fetch(base + '/api/session')).json();
    expect(session).toMatchObject({ user: null, setupRequired: true });

    const owner = await post('/api/signup', { name: 'Ada Owner', email: 'Ada@Example.com', password: 'correct horse' });
    expect(owner.res.status).toBe(200);
    expect(owner.data.user).toMatchObject({ email: 'ada@example.com', role: 'owner' });
    expect(Object.values(hub.data.users).map((u) => u.name)).toContain('Ada Owner');

    const blocked = await post('/api/signup', { name: 'Bo', email: 'bo@example.com', password: 'password1' });
    expect(blocked.res.status).toBe(403);

    const invite = await post('/api/invites', { email: 'bo@example.com' }, owner.cookie);
    const token = new URL(String(invite.data.url)).searchParams.get('invite')!;
    expect((await (await fetch(`${base}/api/invites/${token}`)).json()).valid).toBe(true);

    const wrongEmail = await post('/api/signup', { name: 'Eve', email: 'eve@example.com', password: 'password1', invite: token });
    expect(wrongEmail.res.status).toBe(403);
    const bo = await post('/api/signup', { name: 'Bo Member', email: 'bo@example.com', password: 'password1', invite: token });
    expect(bo.data.user).toMatchObject({ role: 'member' });
    const reuse = await post('/api/signup', { name: 'Bo 2', email: 'bo2@example.com', password: 'password1', invite: token });
    expect(reuse.res.status).toBe(403);
  });

  it('signs in with the right password only, and blocks cross-site posts', async () => {
    await start(true);
    expect((await post('/api/login', { email: 'avery@tasklane.dev', password: 'nope' })).res.status).toBe(401);
    const ok = await post('/api/login', { email: 'avery@tasklane.dev', password: 'demo-password' });
    expect(ok.res.status).toBe(200);
    const me = await (await fetch(base + '/api/session', { headers: { cookie: ok.cookie! } })).json();
    expect(me.user.name).toBe('Avery Chen');

    const res = await fetch(base + '/api/invites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: ok.cookie!, origin: 'https://evil.example' },
      body: '{}',
    });
    expect(res.status).toBe(403);
  });
});

describe('realtime collaboration', () => {
  it('broadcasts one member’s change to everyone and persists it', async () => {
    await start(true);
    const a = (await post('/api/login', { email: 'avery@tasklane.dev', password: 'demo-password' })).cookie!;
    const b = (await post('/api/login', { email: 'maya@tasklane.dev', password: 'demo-password' })).cookie!;
    const alice = connect(a);
    const maya = connect(b);
    const snapA = await alice.next((m) => m.type === 'snapshot');
    await maya.next((m) => m.type === 'snapshot');
    expect(snapA.me).toBe('u_avery');
    await maya.next((m) => m.type === 'presence' && (m.online as string[]).length === 2);

    alice.send({
      id: 'abc123-1',
      name: 'createTask',
      args: [{ name: 'Shared task', project: 'p_website', assignee: 'u_maya' }],
    });
    const seenByMaya = await maya.next((m) => m.type === 'patch' && m.commandId === 'abc123-1');
    expect(JSON.stringify(seenByMaya.patches)).toContain('Shared task');
    expect(seenByMaya.actor).toBe('u_avery');
    await alice.next((m) => m.type === 'patch' && m.commandId === 'abc123-1');

    const task = hub.data.tasks['abc123-1-0'];
    expect(task).toMatchObject({ name: 'Shared task', assignee: 'u_maya', created_by: 'u_avery' });
    expect(hub.data.order['my:u_maya:recent']).toContain('abc123-1-0');

    // Duplicates (e.g. resent after a reconnect) are acknowledged, not applied twice.
    alice.send({ id: 'abc123-1', name: 'createTask', args: [{ name: 'Shared task' }] });
    await alice.next((m) => m.type === 'ack' && m.commandId === 'abc123-1');

    alice.ws.close();
    maya.ws.close();
    await hub.flush();
    const reloaded = await Hub.load(sql, () => emptyWorkspace());
    expect(reloaded.data.tasks['abc123-1-0']?.name).toBe('Shared task');
  });

  it('rejects malformed or unsafe commands without changing anything', async () => {
    await start(true);
    const cookie = (await post('/api/login', { email: 'avery@tasklane.dev', password: 'demo-password' })).cookie!;
    const c = connect(cookie);
    await c.next((m) => m.type === 'snapshot');
    const before = hub.version;
    c.send({ id: 'x-1', name: 'updateTask', args: ['__proto__', { name: 'polluted' }] });
    c.send({ id: 'x-2', name: 'constructor', args: [] });
    c.send({ id: 'x-3', name: 'createTask', args: [{ name: 'ok', extra: true }] });
    c.send({ id: 'x-4', name: 'addResource', args: ['p_website', 'Bad', 'javascript:alert(1)'] });
    for (const id of ['x-1', 'x-2', 'x-3', 'x-4']) await c.next((m) => m.type === 'reject' && m.commandId === id);
    expect(hub.version).toBe(before);
    expect(({} as Record<string, unknown>).name).toBeUndefined();
    c.ws.close();
  });

  it('refuses websocket connections without a session', async () => {
    await start();
    const ws = new WebSocket(base.replace('http', 'ws') + '/ws');
    const code = await new Promise<number>((resolve) => ws.on('close', (c) => resolve(c)));
    expect(code).toBe(4401);
  });
});
