import { enablePatches, produceWithPatches, type Patch } from 'immer';
import { commandSpecs, commands, makeCtx, runCommand, type Command, type CommandName } from '@/shared/commands';
import { emptyUserState, type WorkspaceData } from '@/shared/db';
import { isGid, validateArgs } from '@/shared/validate';
import type { Sql } from './sql';
import type { Gid } from '@/types';

enablePatches();

export interface Client {
  userId: Gid;
  sessionHash: string;
  send: (message: unknown) => void;
  close: (code: number, reason: string) => void;
}

const WORKSPACE_ID = 'main';
const RECENT_LIMIT = 2000;

type Result = { ok: true; patches: Patch[] } | { ok: true; duplicate: true } | { ok: false; error: string };

/**
 * Holds the authoritative workspace in memory, applies commands one at a time,
 * broadcasts the resulting patches and persists the document to the database.
 * The service must run as a single instance.
 */
export class Hub {
  readonly clients = new Set<Client>();
  private recent: string[] = [];
  private recentSet = new Set<string>();
  private saving: Promise<void> | null = null;
  private dirty = false;

  private constructor(
    private sql: Sql,
    public data: WorkspaceData,
    public version: number,
  ) {}

  static async load(sql: Sql, initial: () => WorkspaceData): Promise<Hub> {
    const { rows } = await sql.query<{ data: WorkspaceData; version: string | number }>(
      'select data, version from workspace_state where id = $1',
      [WORKSPACE_ID],
    );
    if (rows[0]) return new Hub(sql, rows[0].data, Number(rows[0].version));
    const hub = new Hub(sql, initial(), 1);
    await hub.flush();
    return hub;
  }

  apply(actor: Gid, raw: unknown): Result & { commandId?: string } {
    const cmd = raw as Partial<Command>;
    const commandId = typeof cmd?.id === 'string' ? cmd.id : undefined;
    try {
      if (!commandId || !/^[A-Za-z0-9-]{1,40}$/.test(commandId)) throw new Error('invalid command id');
      if (this.recentSet.has(commandId)) return { ok: true, duplicate: true, commandId };
      const name = cmd.name as CommandName;
      if (typeof name !== 'string' || !Object.prototype.hasOwnProperty.call(commands, name)) throw new Error('unknown command');
      validateArgs(cmd.args, commandSpecs[name]);
      const ctx = makeCtx(actor, commandId, new Date().toISOString(), (id) => this.isTaken(id));
      const [next, patches] = produceWithPatches(this.data, (draft) => {
        runCommand(draft, ctx, name, cmd.args as never);
      });
      this.remember(commandId);
      if (patches.length) this.commit(next, patches, commandId, actor);
      return { ok: true, patches, commandId };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'command failed', commandId };
    }
  }

  /** Server-side changes such as adding a newly registered member. */
  update(fn: (draft: WorkspaceData) => void) {
    const [next, patches] = produceWithPatches(this.data, fn);
    if (patches.length) this.commit(next, patches);
  }

  /** Replace everything (test reset). Clients reconnect and get a fresh snapshot. */
  replace(data: WorkspaceData) {
    this.data = data;
    this.version += 1;
    this.recent = [];
    this.recentSet.clear();
    this.scheduleSave();
    for (const c of this.clients) c.close(4000, 'reset');
  }

  ensureMember(user: { gid: Gid; name: string; email: string; color: WorkspaceData['users'][string]['color'] }) {
    this.update((d) => {
      d.users[user.gid] = { ...d.users[user.gid], ...user };
      d.userState[user.gid] ??= emptyUserState();
      const general = d.teams.t_general;
      if (general && !general.members.includes(user.gid)) general.members.push(user.gid);
    });
  }

  snapshotFor(userId: Gid) {
    return { type: 'snapshot', data: this.data, me: userId, applied: this.recent.slice(-500), version: this.version };
  }

  onlineUsers(): Gid[] {
    return [...new Set([...this.clients].map((c) => c.userId))];
  }

  broadcastPresence() {
    const msg = { type: 'presence', online: this.onlineUsers() };
    for (const c of this.clients) c.send(msg);
  }

  async flush(): Promise<void> {
    this.dirty = true;
    await this.saveLoop();
  }

  private remember(commandId: string) {
    this.recent.push(commandId);
    this.recentSet.add(commandId);
    if (this.recent.length > RECENT_LIMIT) this.recentSet.delete(this.recent.shift()!);
  }

  private commit(next: WorkspaceData, patches: Patch[], commandId?: string, actor?: Gid) {
    this.data = next;
    this.version += 1;
    const msg = { type: 'patch', patches, commandId, actor, version: this.version };
    for (const c of this.clients) c.send(msg);
    this.scheduleSave();
  }

  private isTaken(id: string): boolean {
    if (!isGid(id)) return true;
    const d = this.data;
    return [d.tasks, d.stories, d.projects, d.sections, d.users].some((r) => Object.prototype.hasOwnProperty.call(r, id));
  }

  private scheduleSave() {
    this.dirty = true;
    void this.saveLoop().catch((err) => console.error('Failed to save workspace', err));
  }

  /** Writes the latest document; overlapping requests coalesce into one more write. */
  private saveLoop(): Promise<void> {
    if (this.saving) return this.saving;
    this.saving = (async () => {
      try {
        while (this.dirty) {
          this.dirty = false;
          const data = this.data;
          const version = this.version;
          await this.sql.query(
            `insert into workspace_state (id, data, version, updated_at) values ($1, $2, $3, now())
             on conflict (id) do update set data = excluded.data, version = excluded.version, updated_at = now()`,
            [WORKSPACE_ID, JSON.stringify(data), version],
          );
        }
      } finally {
        this.saving = null;
      }
    })();
    return this.saving;
  }
}
