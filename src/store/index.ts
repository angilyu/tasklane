import { create } from 'zustand';
import { applyPatches, enablePatches, produce, type Patch } from 'immer';
import { emptyWorkspace } from '@/data/seed';
import { emptyUserState, type Db, type WorkspaceData } from '@/shared/db';
import {
  commands,
  makeCtx,
  runCommand,
  type Command,
  type CommandArgs,
  type CommandName,
  type CommandResult,
} from '@/shared/commands';
import type { Gid } from '@/types';

export type { NewTaskInput, NewProjectInput, TaskPatch } from '@/shared/commands';

enablePatches();

export interface SyncState {
  status: 'connecting' | 'online' | 'offline';
  /** Members with an open connection right now. */
  online: Gid[];
}

type CommandActions = { [N in CommandName]: (...args: CommandArgs<N>) => CommandResult<N> };

export interface Session {
  ready: boolean;
  sync: SyncState;
  /** Replace the whole workspace, for example from a server snapshot or in tests. */
  loadWorkspace: (data: WorkspaceData, me: Gid) => void;
  setSync: (patch: Partial<SyncState>) => void;
}

export type State = Db & CommandActions & Session;

export interface Transport {
  send: (cmd: Command) => void;
}

interface PendingCommand {
  cmd: Command;
  now: string;
}

/** Last state confirmed by the server, and local commands it has not confirmed yet. */
let confirmed: WorkspaceData = emptyWorkspace();
let view: WorkspaceData = confirmed;
let pending: PendingCommand[] = [];
let transport: Transport | null = null;
let onReject: ((message: string) => void) | null = null;

const clientId = Math.random().toString(36).slice(2, 10);
let counter = 0;

function project(data: WorkspaceData, me: Gid): Db {
  return { ...data, me, ...(data.userState[me] ?? emptyUserState()) };
}

function replay(me: Gid) {
  view = pending.length
    ? produce(confirmed, (draft) => {
        for (const p of pending) {
          try {
            runCommand(draft, makeCtx(me, p.cmd.id, p.now), p.cmd.name, p.cmd.args);
          } catch {
            // The server will reject it too; skip it locally.
          }
        }
      })
    : confirmed;
  useStore.setState(project(view, me));
}

function dispatch<N extends CommandName>(name: N, args: CommandArgs<N>): CommandResult<N> {
  const me = useStore.getState().me;
  const cmd = { id: `${clientId}-${(++counter).toString(36)}`, name, args } as Command;
  const now = new Date().toISOString();
  let result!: CommandResult<N>;
  view = produce(view, (draft) => {
    result = runCommand(draft, makeCtx(me, cmd.id, now), name, args);
  });
  if (transport) {
    pending.push({ cmd, now });
    transport.send(cmd);
  } else {
    confirmed = view;
  }
  useStore.setState(project(view, me));
  return result;
}

const actions = Object.fromEntries(
  (Object.keys(commands) as CommandName[]).map((name) => [
    name,
    (...args: unknown[]) => dispatch(name, args as CommandArgs<typeof name>),
  ]),
) as CommandActions;

export const useStore = create<State>()((set) => ({
  ...project(confirmed, ''),
  ...actions,
  ready: false,
  sync: { status: 'connecting', online: [] },
  loadWorkspace: (data, me) => {
    confirmed = data;
    pending = [];
    view = data;
    set({ ...project(data, me), ready: true });
  },
  setSync: (patch) => set((s) => ({ sync: { ...s.sync, ...patch } })),
}));

export const useMe = () => useStore((s) => s.users[s.me]);

// Hooks used by the realtime connection (src/lib/sync.ts).

export function setTransport(t: Transport | null, rejectHandler?: (message: string) => void) {
  transport = t;
  onReject = rejectHandler ?? null;
  if (!t) {
    confirmed = view;
    pending = [];
  }
}

export function pendingCommands(): Command[] {
  return pending.map((p) => p.cmd);
}

export function receiveSnapshot(data: WorkspaceData, me: Gid, applied: string[] = []) {
  confirmed = data;
  const done = new Set(applied);
  pending = pending.filter((p) => !done.has(p.cmd.id));
  useStore.setState({ me, ready: true });
  replay(me);
}

export function receivePatches(patches: Patch[], commandId?: string) {
  confirmed = applyPatches(confirmed, patches);
  if (commandId) pending = pending.filter((p) => p.cmd.id !== commandId);
  replay(useStore.getState().me);
}

export function receiveAck(commandId: string) {
  pending = pending.filter((p) => p.cmd.id !== commandId);
  replay(useStore.getState().me);
}

export function receiveReject(commandId: string, message: string) {
  pending = pending.filter((p) => p.cmd.id !== commandId);
  replay(useStore.getState().me);
  onReject?.(message);
}
