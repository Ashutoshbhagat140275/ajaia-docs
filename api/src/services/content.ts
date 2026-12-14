import { getSchema } from "@tiptap/core";
import { Node as PMNode, type Schema } from "@tiptap/pm/model";
import { editorExtensions, isSafeHref, MAX_CONTENT_BYTES } from "@ajaia/shared";
import { HttpError, badRequest } from "../errors";

let schema: Schema | undefined;
export const editorSchema = () => (schema ??= getSchema(editorExtensions()));

/**
 * The server-side cleaning step: content must be valid TipTap JSON for our editor schema (unknown nodes,
 * marks or attributes like event handlers can't exist), links must be http/https/mailto, and it must fit a row.
 * Returns the normalized JSON string to store.
 */
export function validateContent(json: unknown): string {
  let node: PMNode;
  try {
    node = PMNode.fromJSON(editorSchema(), json);
    node.check();
  } catch {
    throw badRequest("This document contains content we can't save.");
  }
  node.descendants((n) => {
    for (const mark of n.marks) {
      if (mark.type.name === "link" && !isSafeHref(mark.attrs.href)) {
        throw badRequest("Only http, https and mailto links are allowed.");
      }
    }
    return true;
  });
  const out = JSON.stringify(node.toJSON());
  if (Buffer.byteLength(out, "utf8") > MAX_CONTENT_BYTES) {
    throw new HttpError(413, "CONTENT_TOO_LARGE", "This document is too large to save (max ~350 KB of text).");
  }
  return out;
}
