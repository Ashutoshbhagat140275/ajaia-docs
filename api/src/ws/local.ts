import { randomUUID } from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import { onConnect, onDisconnect, onMessage } from "./handlers";
import { setBroadcaster, type Broadcaster } from "./broadcaster";

/** Local stand-in for API Gateway's WebSocket API: same handlers, sockets kept in memory. */
export function startLocalWsServer(port: number) {
  const sockets = new Map<string, WebSocket>();
  const broadcaster: Broadcaster = {
    async send(id, message) {
      const s = sockets.get(id);
      if (!s || s.readyState !== WebSocket.OPEN) return false;
      s.send(message);
      return true;
    },
    async close(id) {
      sockets.get(id)?.close(4403, "access removed");
    },
  };
  setBroadcaster(broadcaster);

  const wss = new WebSocketServer({ port });
  wss.on("connection", async (socket, req) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const connectionId = randomUUID();
    const { status } = await onConnect({
      connectionId,
      token: url.searchParams.get("token") ?? undefined,
      docId: url.searchParams.get("docId") ?? undefined,
    }).catch((e) => {
      console.error("connect failed", e);
      return { status: 500 };
    });
    if (status !== 200) {
      socket.close(4000 + status, "refused");
      return;
    }
    sockets.set(connectionId, socket);
    // Messages are handled one at a time per socket, like API Gateway's ordered delivery per connection.
    let chain = Promise.resolve();
    socket.on("message", (raw) => {
      chain = chain.then(() => onMessage(connectionId, raw.toString(), broadcaster)).catch((e) => console.error("message failed", e));
    });
    socket.on("close", () => {
      sockets.delete(connectionId);
      chain.then(() => onDisconnect(connectionId)).catch((e) => console.error("disconnect failed", e));
    });
  });
  return wss;
}
