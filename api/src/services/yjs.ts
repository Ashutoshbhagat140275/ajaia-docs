import * as Y from "yjs";
import { prosemirrorJSONToYDoc, yDocToProsemirrorJSON } from "y-prosemirror";
import { MAX_CONTENT_BYTES } from "@ajaia/shared";
import { editorSchema } from "./content";
import { getDocument, markLiveSeeded, writeSnapshot, type DocumentRow } from "../repos/documents";
import { appendUpdate, deleteUpdates, listUpdates, SEED_UPDATE_ID } from "../repos/docUpdates";

/** TipTap's Collaboration extension stores the document in this Y.XmlFragment. */
export const YFIELD = "default";

export function seedFromJson(contentJson: string): Uint8Array {
  const ydoc = prosemirrorJSONToYDoc(editorSchema(), JSON.parse(contentJson), YFIELD);
  return Y.encodeStateAsUpdate(ydoc);
}

export function toJsonSnapshot(state: Uint8Array): string {
  const ydoc = new Y.Doc();
  Y.applyUpdate(ydoc, state);
  return JSON.stringify(yDocToProsemirrorJSON(ydoc, YFIELD));
}

/** First live load of a document: turn its stored JSON into Yjs once (fixed seed id + flag make it race-safe). */
export async function ensureSeeded(doc: DocumentRow): Promise<void> {
  if (doc.liveSeeded) return;
  await appendUpdate({ docId: doc.docId, updateId: SEED_UPDATE_ID, data: seedFromJson(doc.content), userId: "system", kind: "seed" });
  await markLiveSeeded(doc.docId);
}

export async function loadMergedState(doc: DocumentRow): Promise<Uint8Array> {
  await ensureSeeded(doc);
  const rows = await listUpdates(doc.docId);
  return Y.mergeUpdates(rows.map((r) => r.data));
}

/** Squash all live-edit rows into one. New rows are written before old ones are deleted, so nothing is lost. */
export async function compact(docId: string): Promise<void> {
  const rows = await listUpdates(docId);
  if (rows.length < 2) return;
  const merged = Y.mergeUpdates(rows.map((r) => r.data));
  if (merged.byteLength > MAX_CONTENT_BYTES) {
    console.warn(`compact skipped for ${docId}: ${merged.byteLength} bytes`);
    return;
  }
  await appendUpdate({ docId, data: merged, userId: "system", kind: "compacted" });
  if (await getDocument(docId)) await writeSnapshot(docId, toJsonSnapshot(merged), new Date().toISOString());
  await deleteUpdates(docId, rows.map((r) => r.updateId));
}
