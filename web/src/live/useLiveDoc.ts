import { useEffect, useState } from "react";
import * as Y from "yjs";
import { Awareness, applyAwarenessUpdate, encodeAwarenessUpdate, removeAwarenessStates } from "y-protocols/awareness";
import type { Role, UserColor } from "@ajaia/shared";
import { api, ApiRequestError, WS_URL } from "../lib/api";
import { clearSession, getSession } from "../lib/session";
import type { LiveState, PresencePerson } from "../components/ui";

export interface LiveUser { userId: string; name: string; colorKey: UserColor; color: string; role: Role }

const REMOTE = "remote";
const toB64 = (u: Uint8Array) => {
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromB64 = (b: string) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));

/**
 * One Yjs document per open editor, kept in sync over our WebSocket protocol (spec/03 M6):
 * open socket -> load merged state over HTTP -> send local updates and presence; reconnect with back-off.
 */
export function useLiveDoc(docId: string, me: LiveUser) {
  const [live, setLive] = useState<{ ydoc: Y.Doc; awareness: Awareness } | null>(null);
  const [status, setStatus] = useState<LiveState>("connecting");
  const [ready, setReady] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [people, setPeople] = useState<PresencePerson[]>([]);

  useEffect(() => {
    const ydoc = new Y.Doc();
    const awareness = new Awareness(ydoc);
    awareness.setLocalStateField("user", me);
    setLive({ ydoc, awareness });
    let ws: WebSocket | null = null;
    let stopped = false;
    let everOpened = false;
    let synced = false;
    let attempt = 0;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let offlineTimer: ReturnType<typeof setTimeout> | undefined;

    const send = (m: object) => {
      if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
    };
    const sendMyPresence = () => send({ type: "awareness", data: toB64(encodeAwarenessUpdate(awareness, [ydoc.clientID])) });

    const refreshPeople = () => {
      const byUser = new Map<string, PresencePerson>();
      awareness.getStates().forEach((st) => {
        const u = (st as { user?: LiveUser }).user;
        if (u?.userId && !byUser.has(u.userId)) byUser.set(u.userId, { userId: u.userId, name: u.name, color: u.colorKey, role: u.role, you: u.userId === me.userId });
      });
      setPeople([...byUser.values()].sort((a, b) => Number(!!b.you) - Number(!!a.you)));
    };

    const mayEdit = me.role === "owner" || me.role === "editor";

    // Every message is one Lambda call on AWS, and accounts can have low concurrency limits.
    // So keystrokes are merged and sent every BATCH_MS, presence at most every PRESENCE_MS,
    // and RESYNC_MS after typing stops the full state is sent once: if any message was dropped
    // (e.g. throttled), the server and other tabs get the missing pieces (Yjs ignores duplicates).
    const BATCH_MS = 200, PRESENCE_MS = 300, RESYNC_MS = 2000, MAX_RESYNC_BYTES = 85_000;
    let pending: Uint8Array[] = [];
    let batchTimer: ReturnType<typeof setTimeout> | undefined;
    let resyncTimer: ReturnType<typeof setTimeout> | undefined;
    let presenceTimer: ReturnType<typeof setTimeout> | undefined;
    const flush = () => {
      batchTimer = undefined;
      if (!pending.length || ws?.readyState !== WebSocket.OPEN) return;
      const merged = Y.mergeUpdates(pending);
      pending = [];
      send({ type: "update", data: toB64(merged) });
      clearTimeout(resyncTimer);
      resyncTimer = setTimeout(() => {
        const full = Y.encodeStateAsUpdate(ydoc);
        if (full.byteLength <= MAX_RESYNC_BYTES) send({ type: "update", data: toB64(full) });
      }, RESYNC_MS);
    };
    const onDocUpdate = (u: Uint8Array, origin: unknown) => {
      if (origin === REMOTE || !mayEdit) return;
      pending.push(u);
      batchTimer ??= setTimeout(flush, BATCH_MS);
    };
    const onAwareness = (_changes: unknown, origin: unknown) => {
      if (origin !== "local") return;
      presenceTimer ??= setTimeout(() => {
        presenceTimer = undefined;
        sendMyPresence();
      }, PRESENCE_MS);
    };
    ydoc.on("update", onDocUpdate);
    awareness.on("update", onAwareness);
    awareness.on("change", refreshPeople);
    refreshPeople();

    const stop = () => {
      stopped = true;
      clearTimeout(retryTimer);
      clearTimeout(offlineTimer);
      clearTimeout(resyncTimer);
      clearTimeout(presenceTimer);
      if (batchTimer) {
        clearTimeout(batchTimer);
        flush();
      }
      ws?.close();
    };

    function connect() {
      const session = getSession();
      if (!session) return;
      const socket = new WebSocket(`${WS_URL}?docId=${encodeURIComponent(docId)}&token=${encodeURIComponent(session.token)}`);
      ws = socket;
      socket.onopen = async () => {
        everOpened = true;
        try {
          const { state } = await api.liveState(docId);
          if (socket !== ws) return;
          Y.applyUpdate(ydoc, fromB64(state), REMOTE);
          // Edits made while we were away are pushed once (Yjs ignores what the server already has).
          if (synced && mayEdit) send({ type: "update", data: toB64(Y.encodeStateAsUpdate(ydoc)) });
          synced = true;
          attempt = 0;
          clearTimeout(offlineTimer);
          offlineTimer = undefined;
          setReady(true);
          setStatus("live");
          send({ type: "hello" });
          sendMyPresence();
        } catch (e) {
          if (e instanceof ApiRequestError && e.status === 404) {
            setNotFound(true);
            stop();
          } else socket.close();
        }
      };
      socket.onmessage = (ev) => {
        let m: { type?: string; data?: string; code?: string };
        try {
          m = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        if (m.type === "update" && m.data) Y.applyUpdate(ydoc, fromB64(m.data), REMOTE);
        else if (m.type === "awareness" && m.data) applyAwarenessUpdate(awareness, fromB64(m.data), REMOTE);
        else if (m.type === "hello") sendMyPresence();
        else if (m.type === "error" && m.code === "FORBIDDEN") {
          setRemoved(true);
          stop();
        }
      };
      socket.onclose = async (ev) => {
        if (stopped || socket !== ws) return;
        if (ev.code === 4401) {
          clearSession();
          window.location.assign("/login?expired=1");
          return;
        }
        if (ev.code === 4403 || (!everOpened && attempt === 0)) {
          // Refused at connect (AWS gives no close code): ask the API whether we still have access.
          try {
            await api.liveState(docId);
          } catch (e) {
            if (e instanceof ApiRequestError && e.status === 404) {
              setNotFound(true);
              return stop();
            }
          }
        }
        setStatus(synced ? "reconnecting" : "connecting");
        offlineTimer ??= setTimeout(() => setStatus("offline"), 30_000);
        const delay = Math.min(1000 * 2 ** attempt, 10_000);
        attempt++;
        retryTimer = setTimeout(connect, delay);
      };
    }
    connect();

    return () => {
      removeAwarenessStates(awareness, [ydoc.clientID], "local");
      sendMyPresence();
      stop();
      ydoc.off("update", onDocUpdate);
      awareness.destroy();
      ydoc.destroy();
    };
    // me is stable for the life of the page (one signed-in user)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId]);

  return { live, status, ready, removed, notFound, people };
}
