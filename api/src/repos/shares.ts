import { BatchWriteCommand, DeleteCommand, GetCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import type { ShareRole } from "@ajaia/shared";
import { db } from "../db/client";
import { T } from "../db/tables";

export interface ShareRow {
  docId: string;
  userId: string;
  role: ShareRole;
  grantedBy: string;
  createdAt: string;
  updatedAt: string;
}

export async function getShare(docId: string, userId: string): Promise<ShareRow | undefined> {
  const r = await db().send(new GetCommand({ TableName: T.shares(), Key: { docId, userId } }));
  return r.Item as ShareRow | undefined;
}

export async function listSharesForDoc(docId: string): Promise<ShareRow[]> {
  const r = await db().send(
    new QueryCommand({ TableName: T.shares(), KeyConditionExpression: "docId = :d", ExpressionAttributeValues: { ":d": docId } }),
  );
  return (r.Items ?? []) as ShareRow[];
}

export async function listSharesForUser(userId: string): Promise<ShareRow[]> {
  const out: ShareRow[] = [];
  let ExclusiveStartKey: Record<string, unknown> | undefined;
  do {
    const r = await db().send(
      new QueryCommand({
        TableName: T.shares(),
        IndexName: "byUser",
        KeyConditionExpression: "userId = :u",
        ExpressionAttributeValues: { ":u": userId },
        ExclusiveStartKey,
      }),
    );
    out.push(...((r.Items ?? []) as ShareRow[]));
    ExclusiveStartKey = r.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return out;
}

/** Adds or updates one share; keeps createdAt on update. */
export async function upsertShare(row: Omit<ShareRow, "createdAt" | "updatedAt">, now: string): Promise<void> {
  const existing = await getShare(row.docId, row.userId);
  await db().send(
    new PutCommand({ TableName: T.shares(), Item: { ...row, createdAt: existing?.createdAt ?? now, updatedAt: now } }),
  );
}

export async function deleteShare(docId: string, userId: string): Promise<void> {
  await db().send(new DeleteCommand({ TableName: T.shares(), Key: { docId, userId } }));
}

export async function deleteAllSharesForDoc(docId: string): Promise<void> {
  const rows = await listSharesForDoc(docId);
  for (let i = 0; i < rows.length; i += 25) {
    await db().send(
      new BatchWriteCommand({
        RequestItems: {
          [T.shares()]: rows.slice(i, i + 25).map((r) => ({ DeleteRequest: { Key: { docId: r.docId, userId: r.userId } } })),
        },
      }),
    );
  }
}
