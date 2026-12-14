import { can } from "@ajaia/shared";
import { verifyToken } from "../auth";
import { getDocument, touchDocument } from "../repos/documents";
import { deleteConnection, getConnection, listConnectionsForDoc, putConnection } from "../repos/connections";
import { appendUpdate, countUpdates } from "../repos/docUpdates";
import { getRole } from "../services/access";
import { compact } from "../services/yjs";
import { getBroadcaster, type Broadcaster } from "./broadcaster";

export const MAX_MESSAGE_BYTES = 120_000;
export const COMPACT_AT = 100;

/** Pure handlers: the AWS Lambdas and the local `ws` server both call these (spec/03 M6 - Live editing (WebSocket)). */
export async function onConnect(input: { connectionId: string; token?: string; docId?: string }): Promise<{ status: number }> {
  const user = verifyToken(input.token);
  if (!user) return { status: 401 };
  if (!input.docId) return { status: 400 };
  const role = await getRole(user.userId, await getDocument(input.docId));
  if (!can(role, "liveJoin")) return { status: 403 };
  await putConnection({ connectionId: input.connectionId, docId: input.docId, userId: user.userId, role: role! });
  return { status: 200 };
}

async function broadcast(b: Broadcaster, docId: string, exceptConnectionId: string, message: string) {
  const conns = await listConnectionsForDoc(docId);
  await Promise.all(
    conns
      .filter((c) => c.connectionId !== exceptConnectionId)
      .map(async (c) => {
        if (!(await b.send(c.connectionId, message))) await deleteConnection(c.connectionId);
      }),
  );
}

export async function onMessage(connectionId: string, body: string, b: Broadcaster | undefined = getBroadcaster()): Promise<void> {
  if (!b) return;
  if (Buffer.byteLength(body, "utf8") > MAX_MESSAGE_BYTES) return void console.warn("ws message too large; dropped");
  const conn = await getConnection(connectionId);
  if (!conn) return;
  let msg: { type?: unknown; data?: unknown };
  try {
    msg = JSON.parse(body);
  } catch {
    return;
  }
  if (msg.type === "update" && typeof msg.data === "string") {
    if (!can(conn.role, "liveEdit")) return void console.warn(`dropped update from ${conn.role} ${conn.userId}`);
    await appendUpdate({ docId: conn.docId, data: Buffer.from(msg.data, "base64"), userId: conn.userId, kind: "update" });
    await touchDocument(conn.docId, new Date().toISOString());
    await broadcast(b, conn.docId, connectionId, JSON.stringify({ type: "update", data: msg.data }));
    if ((await countUpdates(conn.docId)) >= COMPACT_AT) await compact(conn.docId).catch((e) => console.error("compact failed", e));
    return;
  }
  if (msg.type === "awareness" && typeof msg.data === "string") {
    await broadcast(b, conn.docId, connectionId, JSON.stringify({ type: "awareness", data: msg.data }));
    return;
  }
  if (msg.type === "hello") {
    await broadcast(b, conn.docId, connectionId, JSON.stringify({ type: "hello" }));
  }
}

export async function onDisconnect(connectionId: string): Promise<void> {
  const conn = await getConnection(connectionId);
  await deleteConnection(connectionId);
  if (!conn) return;
  const others = await listConnectionsForDoc(conn.docId);
  if (others.length === 0) await compact(conn.docId).catch((e) => console.error("compact failed", e));
}

/** Called when the owner removes someone: tell their open tabs and close them (best effort). */
export async function closeUserConnections(docId: string, userId: string, b: Broadcaster | undefined = getBroadcaster()): Promise<void> {
  if (!b) return;
  const conns = (await listConnectionsForDoc(docId)).filter((c) => c.userId === userId);
  for (const c of conns) {
    await b.send(c.connectionId, JSON.stringify({ type: "error", code: "FORBIDDEN" }));
    await b.close(c.connectionId);
    await deleteConnection(c.connectionId);
  }
}
