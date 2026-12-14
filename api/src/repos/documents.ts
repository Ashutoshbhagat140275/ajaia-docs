import { BatchGetCommand, DeleteCommand, GetCommand, PutCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { db } from "../db/client";
import { T } from "../db/tables";

export interface DocumentRow {
  docId: string;
  ownerId: string;
  title: string;
  content: string; // TipTap JSON as a string
  version: number;
  source: "blank" | "import" | "seed";
  createdAt: string;
  updatedAt: string;
  liveSeeded?: boolean;
}

export class VersionConflictError extends Error {}

const isConditionFail = (e: unknown) => (e as Error)?.name === "ConditionalCheckFailedException";

export async function createDocument(row: DocumentRow, opts: { ifNotExists?: boolean } = {}): Promise<boolean> {
  try {
    await db().send(
      new PutCommand({
        TableName: T.documents(),
        Item: row,
        ...(opts.ifNotExists ? { ConditionExpression: "attribute_not_exists(docId)" } : {}),
      }),
    );
    return true;
  } catch (e) {
    if (opts.ifNotExists && isConditionFail(e)) return false;
    throw e;
  }
}

export async function getDocument(docId: string): Promise<DocumentRow | undefined> {
  const r = await db().send(new GetCommand({ TableName: T.documents(), Key: { docId } }));
  return r.Item as DocumentRow | undefined;
}

export async function listOwnedDocumentIds(ownerId: string): Promise<string[]> {
  const ids: string[] = [];
  let ExclusiveStartKey: Record<string, unknown> | undefined;
  do {
    const r = await db().send(
      new QueryCommand({
        TableName: T.documents(),
        IndexName: "byOwner",
        KeyConditionExpression: "ownerId = :o",
        ExpressionAttributeValues: { ":o": ownerId },
        ScanIndexForward: false,
        ExclusiveStartKey,
      }),
    );
    for (const it of r.Items ?? []) ids.push(it.docId as string);
    ExclusiveStartKey = r.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return ids;
}

/** Summaries only (no content), in any order. */
export async function getDocumentsByIds(docIds: string[]): Promise<Omit<DocumentRow, "content">[]> {
  const out: Omit<DocumentRow, "content">[] = [];
  for (let i = 0; i < docIds.length; i += 100) {
    const chunk = docIds.slice(i, i + 100);
    let keys: Record<string, unknown>[] | undefined = chunk.map((docId) => ({ docId }));
    while (keys && keys.length) {
      const r = await db().send(
        new BatchGetCommand({
          RequestItems: {
            [T.documents()]: {
              Keys: keys,
              ProjectionExpression: "docId, ownerId, title, version, #s, createdAt, updatedAt",
              ExpressionAttributeNames: { "#s": "source" },
            },
          },
        }),
      );
      out.push(...((r.Responses?.[T.documents()] ?? []) as Omit<DocumentRow, "content">[]));
      keys = r.UnprocessedKeys?.[T.documents()]?.Keys as Record<string, unknown>[] | undefined;
    }
  }
  return out;
}

export async function renameDocument(docId: string, title: string, now: string): Promise<DocumentRow> {
  const r = await db().send(
    new UpdateCommand({
      TableName: T.documents(),
      Key: { docId },
      UpdateExpression: "SET title = :t, updatedAt = :u",
      ConditionExpression: "attribute_exists(docId)",
      ExpressionAttributeValues: { ":t": title, ":u": now },
      ReturnValues: "ALL_NEW",
    }),
  );
  return r.Attributes as DocumentRow;
}

/** Optimistic save: only succeeds if nobody saved since baseVersion. */
export async function saveContent(docId: string, content: string, baseVersion: number, now: string): Promise<DocumentRow> {
  try {
    const r = await db().send(
      new UpdateCommand({
        TableName: T.documents(),
        Key: { docId },
        UpdateExpression: "SET content = :c, version = version + :one, updatedAt = :u",
        ConditionExpression: "attribute_exists(docId) AND version = :b",
        ExpressionAttributeValues: { ":c": content, ":one": 1, ":u": now, ":b": baseVersion },
        ReturnValues: "ALL_NEW",
      }),
    );
    return r.Attributes as DocumentRow;
  } catch (e) {
    if (isConditionFail(e)) throw new VersionConflictError();
    throw e;
  }
}

export async function touchDocument(docId: string, now: string): Promise<void> {
  await db().send(
    new UpdateCommand({
      TableName: T.documents(),
      Key: { docId },
      UpdateExpression: "SET updatedAt = :u",
      ConditionExpression: "attribute_exists(docId)",
      ExpressionAttributeValues: { ":u": now },
    }),
  ).catch((e) => {
    if (!isConditionFail(e)) throw e;
  });
}

/** Writes the JSON snapshot made from the live (Yjs) state and bumps version, so stale HTTP tabs get a 409. */
export async function writeSnapshot(docId: string, content: string, now: string): Promise<void> {
  await db().send(
    new UpdateCommand({
      TableName: T.documents(),
      Key: { docId },
      UpdateExpression: "SET content = :c, version = version + :one, updatedAt = :u",
      ConditionExpression: "attribute_exists(docId)",
      ExpressionAttributeValues: { ":c": content, ":one": 1, ":u": now },
    }),
  ).catch((e) => {
    if (!isConditionFail(e)) throw e;
  });
}

/** Marks the doc as seeded for live editing. Returns false if another request already did. */
export async function markLiveSeeded(docId: string): Promise<boolean> {
  try {
    await db().send(
      new UpdateCommand({
        TableName: T.documents(),
        Key: { docId },
        UpdateExpression: "SET liveSeeded = :t",
        ConditionExpression: "attribute_exists(docId) AND attribute_not_exists(liveSeeded)",
        ExpressionAttributeValues: { ":t": true },
      }),
    );
    return true;
  } catch (e) {
    if (isConditionFail(e)) return false;
    throw e;
  }
}

export async function deleteDocument(docId: string): Promise<void> {
  await db().send(new DeleteCommand({ TableName: T.documents(), Key: { docId } }));
}
