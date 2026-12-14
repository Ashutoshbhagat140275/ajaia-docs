import { onConnect, onDisconnect, onMessage } from "./handlers";

interface WsEvent {
  requestContext: { connectionId: string; routeKey: string };
  queryStringParameters?: Record<string, string | undefined> | null;
  body?: string | null;
  isBase64Encoded?: boolean;
}

/** API Gateway WebSocket entries ($connect, $disconnect, $default). Each returns a status code to API Gateway. */
export const connect = async (event: WsEvent) => {
  const q = event.queryStringParameters ?? {};
  const { status } = await onConnect({ connectionId: event.requestContext.connectionId, token: q.token, docId: q.docId });
  return { statusCode: status };
};

export const disconnect = async (event: WsEvent) => {
  await onDisconnect(event.requestContext.connectionId);
  return { statusCode: 200 };
};

export const message = async (event: WsEvent) => {
  const body = event.isBase64Encoded && event.body ? Buffer.from(event.body, "base64").toString("utf8") : event.body ?? "";
  await onMessage(event.requestContext.connectionId, body);
  return { statusCode: 200 };
};
