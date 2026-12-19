import type { Patch } from 'immer';
import {
  pendingCommands,
  receiveAck,
  receivePatches,
  receiveReject,
  receiveSnapshot,
  setTransport,
  useStore,
} from '@/store';
import type { WorkspaceData } from '@/shared/db';
import type { Command } from '@/shared/commands';
import type { Gid } from '@/types';

type ServerMessage =
  | { type: 'snapshot'; data: WorkspaceData; me: Gid; applied: string[] }
  | { type: 'patch'; patches: Patch[]; commandId?: string }
  | { type: 'ack'; commandId: string }
  | { type: 'reject'; commandId: string; error: string }
  | { type: 'presence'; online: Gid[] };

/** Opens the realtime connection and keeps it alive. Returns a function that closes it. */
export function connectRealtime(onError: (message: string) => void, onSignedOut: () => void): () => void {
  let ws: WebSocket | null = null;
  let synced = false;
  let closed = false;
  let attempt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const setSync = useStore.getState().setSync;

  const send = (cmd: Command) => {
    if (ws && synced && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'cmd', command: cmd }));
  };

  const open = () => {
    setSync({ status: attempt === 0 ? 'connecting' : 'offline' });
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const socket = new WebSocket(`${proto}://${window.location.host}/ws`);
    ws = socket;
    synced = false;
    socket.onmessage = (event) => {
      const msg = JSON.parse(String(event.data)) as ServerMessage;
      switch (msg.type) {
        case 'snapshot':
          attempt = 0;
          receiveSnapshot(msg.data, msg.me, msg.applied);
          synced = true;
          setSync({ status: 'online' });
          // Anything typed while offline is sent now; the server ignores duplicates.
          for (const cmd of pendingCommands()) send(cmd);
          break;
        case 'patch':
          receivePatches(msg.patches, msg.commandId);
          break;
        case 'ack':
          receiveAck(msg.commandId);
          break;
        case 'reject':
          receiveReject(msg.commandId, msg.error);
          break;
        case 'presence':
          setSync({ online: msg.online });
          break;
      }
    };
    socket.onclose = (event) => {
      if (closed || ws !== socket) return;
      synced = false;
      if (event.code === 4401) {
        onSignedOut();
        return;
      }
      setSync({ status: 'offline' });
      attempt += 1;
      timer = setTimeout(open, Math.min(10_000, 500 * 2 ** Math.min(attempt, 5)));
    };
  };

  setTransport({ send }, onError);
  open();
  return () => {
    closed = true;
    clearTimeout(timer);
    ws?.close();
    setTransport(null);
  };
}
