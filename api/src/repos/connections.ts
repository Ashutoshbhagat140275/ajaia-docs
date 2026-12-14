import { DeleteCommand, GetCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import type { Role } from "@ajaia/shared";
import { db } from "../db/client";
import { T } from "../db/tables";

export interface ConnectionRow {
  connectionId: string;
  docId: string;
  userId: string;
  role: Role;
  connectedAt: string;
  ttl: number;
}

export async function putConnection(row: Omit<ConnectionRow, "connectedAt" | "ttl">): Promise<void> {
  const now = Date.now();
  await db().send(
    new PutCommand({
      TableName: T.connections(),
      Item: { ...row, connectedAt: new Date(now).toISOString(), ttl: Math.floor(now / 1000) + 2 * 3600 },
    }),
  );
}

export async function getConnection(connectionId: string): Promise<ConnectionRow | undefined> {
  const r = await db().send(new GetCommand({ TableName: T.connections(), Key: { connectionId } }));
  return r.Item as ConnectionRow | undefined;
}

export async function deleteConnection(connectionId: string): Promise<void> {
  await db().send(new DeleteCommand({ TableName: T.connections(), Key: { connectionId } }));
}

export async function listConnectionsForDoc(docId: string): Promise<ConnectionRow[]> {
  const r = await db().send(
    new QueryCommand({
      TableName: T.connections(),
      IndexName: "byDoc",
      KeyConditionExpression: "docId = :d",
      ExpressionAttributeValues: { ":d": docId },
    }),
  );
  return (r.Items ?? []) as ConnectionRow[];
}
