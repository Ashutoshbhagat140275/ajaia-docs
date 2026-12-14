import { BatchWriteCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { randomBytes } from "node:crypto";
import { db } from "../db/client";
import { T } from "../db/tables";

export type UpdateKind = "update" | "seed" | "compacted";
export interface UpdateRow {
  docId: string;
  updateId: string;
  data: Uint8Array;
  userId: string;
  kind: UpdateKind;
  createdAt: string;
}

/** Sortable, unique: 13-digit epoch ms + random. The seed row uses a fixed id so two racing seeds can't both land. */
export const newUpdateId = () => `${String(Date.now()).padStart(13, "0")}#${randomBytes(4).toString("hex")}`;
export const SEED_UPDATE_ID = "0000000000000#seed";

export async function appendUpdate(row: Omit<UpdateRow, "updateId" | "createdAt"> & { updateId?: string }): Promise<boolean> {
  const item = { ...row, updateId: row.updateId ?? newUpdateId(), createdAt: new Date().toISOString() };
  try {
    await db().send(
      new PutCommand({ TableName: T.docUpdates(), Item: item, ConditionExpression: "attribute_not_exists(updateId)" }),
    );
    return true;
  } catch (e) {
    if ((e as Error).name === "ConditionalCheckFailedException") return false;
    throw e;
  }
}

export async function listUpdates(docId: string): Promise<UpdateRow[]> {
  const out: UpdateRow[] = [];
  let ExclusiveStartKey: Record<string, unknown> | undefined;
  do {
    const r = await db().send(
      new QueryCommand({
        TableName: T.docUpdates(),
        KeyConditionExpression: "docId = :d",
        ExpressionAttributeValues: { ":d": docId },
        ExclusiveStartKey,
      }),
    );
    out.push(...((r.Items ?? []) as UpdateRow[]));
    ExclusiveStartKey = r.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return out;
}

export async function countUpdates(docId: string): Promise<number> {
  const r = await db().send(
    new QueryCommand({
      TableName: T.docUpdates(),
      KeyConditionExpression: "docId = :d",
      ExpressionAttributeValues: { ":d": docId },
      Select: "COUNT",
    }),
  );
  return r.Count ?? 0;
}

export async function deleteUpdates(docId: string, updateIds: string[]): Promise<void> {
  for (let i = 0; i < updateIds.length; i += 25) {
    await db().send(
      new BatchWriteCommand({
        RequestItems: {
          [T.docUpdates()]: updateIds.slice(i, i + 25).map((updateId) => ({ DeleteRequest: { Key: { docId, updateId } } })),
        },
      }),
    );
  }
}

export async function deleteAllUpdatesForDoc(docId: string): Promise<void> {
  const rows = await listUpdates(docId);
  await deleteUpdates(docId, rows.map((r) => r.updateId));
}
