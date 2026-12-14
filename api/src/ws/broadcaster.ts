import {
  ApiGatewayManagementApiClient,
  DeleteConnectionCommand,
  GoneException,
  PostToConnectionCommand,
} from "@aws-sdk/client-apigatewaymanagementapi";

/** Pushes messages to open WebSockets. Two implementations: API Gateway (AWS) and the local `ws` server. */
export interface Broadcaster {
  /** Returns false when the connection is gone (caller removes its row). */
  send(connectionId: string, message: string): Promise<boolean>;
  close(connectionId: string): Promise<void>;
}

export class ApiGatewayBroadcaster implements Broadcaster {
  private client: ApiGatewayManagementApiClient;
  constructor(endpoint: string) {
    this.client = new ApiGatewayManagementApiClient({ endpoint });
  }
  async send(connectionId: string, message: string) {
    try {
      await this.client.send(new PostToConnectionCommand({ ConnectionId: connectionId, Data: Buffer.from(message) }));
      return true;
    } catch (e) {
      if (e instanceof GoneException || (e as Error).name === "GoneException") return false;
      console.warn("PostToConnection failed", connectionId, (e as Error).name);
      return true;
    }
  }
  async close(connectionId: string) {
    await this.client.send(new DeleteConnectionCommand({ ConnectionId: connectionId })).catch(() => undefined);
  }
}

let current: Broadcaster | undefined;

/** The local dev server sets its own; on AWS one is made from WS_CALLBACK_URL. Undefined = live editing is off. */
export function setBroadcaster(b: Broadcaster | undefined) {
  current = b;
}

export function getBroadcaster(): Broadcaster | undefined {
  if (current) return current;
  if (process.env.WS_CALLBACK_URL) current = new ApiGatewayBroadcaster(process.env.WS_CALLBACK_URL);
  return current;
}
