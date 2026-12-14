import { Router } from "express";
import { randomUUID } from "node:crypto";
import {
  createDocumentBody,
  EMPTY_DOC,
  findUserById,
  importDocumentBody,
  listQuery,
  patchDocumentBody,
  type DocumentDetail,
  type DocumentSummary,
  type Role,
  type UserPublic,
} from "@ajaia/shared";
import { requireUser } from "../auth";
import { forbidden, handle, HttpError } from "../errors";
import {
  createDocument,
  deleteDocument,
  getDocumentsByIds,
  listOwnedDocumentIds,
  renameDocument,
  saveContent,
  VersionConflictError,
  type DocumentRow,
} from "../repos/documents";
import { deleteAllSharesForDoc, listSharesForUser } from "../repos/shares";
import { deleteAllUpdatesForDoc } from "../repos/docUpdates";
import { requireAction } from "../services/access";
import { validateContent } from "../services/content";
import { can } from "@ajaia/shared";

export const documentsRouter = Router();
documentsRouter.use(requireUser);

const owner = (ownerId: string): UserPublic =>
  findUserById(ownerId) ?? { userId: ownerId, name: "Unknown user", email: "", color: "alice" };

function summary(doc: Pick<DocumentRow, "docId" | "title" | "ownerId" | "updatedAt">, myRole: Role): DocumentSummary {
  return { docId: doc.docId, title: doc.title, owner: owner(doc.ownerId), myRole, updatedAt: doc.updatedAt };
}

function detail(doc: DocumentRow, myRole: Role): DocumentDetail {
  return { ...summary(doc, myRole), content: JSON.parse(doc.content), version: doc.version };
}

async function newDocument(ownerId: string, title: string, content: string, source: DocumentRow["source"]) {
  const now = new Date().toISOString();
  const row: DocumentRow = { docId: randomUUID(), ownerId, title, content, version: 1, source, createdAt: now, updatedAt: now };
  await createDocument(row);
  return row;
}

documentsRouter.get(
  "/documents",
  handle(async (req, res) => {
    const { scope, q } = listQuery.parse(req.query);
    const me = req.user!.userId;
    let docs: DocumentSummary[];
    if (scope === "owned") {
      const rows = await getDocumentsByIds(await listOwnedDocumentIds(me));
      docs = rows.map((d) => summary(d, "owner"));
    } else {
      const shares = await listSharesForUser(me);
      const roleByDoc = new Map(shares.map((s) => [s.docId, s.role]));
      const rows = await getDocumentsByIds([...roleByDoc.keys()]);
      docs = rows.map((d) => summary(d, roleByDoc.get(d.docId)!));
    }
    const needle = q?.toLowerCase();
    if (needle) docs = docs.filter((d) => d.title.toLowerCase().includes(needle));
    docs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ documents: docs });
  }),
);

documentsRouter.post(
  "/documents",
  handle(async (req, res) => {
    const body = createDocumentBody.parse(req.body ?? {});
    const row = await newDocument(req.user!.userId, body.title ?? "Untitled document", JSON.stringify(EMPTY_DOC), "blank");
    res.status(201).json(detail(row, "owner"));
  }),
);

documentsRouter.post(
  "/documents/import",
  handle(async (req, res) => {
    const body = importDocumentBody.parse(req.body);
    let content: string;
    try {
      content = validateContent(body.content);
    } catch (e) {
      if (e instanceof HttpError && e.status === 400) throw new HttpError(400, "VALIDATION_ERROR", "This file contains content we can't import.");
      if (e instanceof HttpError && e.status === 413)
        throw new HttpError(413, "CONTENT_TOO_LARGE", "This file is too large to import (max ~350 KB of text after conversion).");
      throw e;
    }
    const row = await newDocument(req.user!.userId, body.title, content, "import");
    res.status(201).json(detail(row, "owner"));
  }),
);

documentsRouter.get(
  "/documents/:docId",
  handle(async (req, res) => {
    const { doc, role } = await requireAction(req.user!.userId, req.params.docId, "read");
    res.json(detail(doc, role));
  }),
);

documentsRouter.patch(
  "/documents/:docId",
  handle(async (req, res) => {
    const body = patchDocumentBody.parse(req.body);
    const me = req.user!.userId;
    let { doc, role } = await requireAction(me, req.params.docId, "read");
    if (body.title !== undefined && !can(role, "rename")) throw forbidden("Only the owner can rename this document.");
    if (body.content !== undefined && !can(role, "edit")) throw forbidden("You can only view this document.");
    const now = new Date().toISOString();
    if (body.content !== undefined) {
      const content = validateContent(body.content);
      try {
        doc = await saveContent(doc.docId, content, body.baseVersion!, now);
      } catch (e) {
        if (e instanceof VersionConflictError)
          throw new HttpError(409, "CONFLICT", "This document was changed somewhere else. Reload to get the latest version.");
        throw e;
      }
    }
    if (body.title !== undefined) doc = await renameDocument(doc.docId, body.title, now);
    res.json({ version: doc.version, updatedAt: doc.updatedAt, title: doc.title });
  }),
);

documentsRouter.delete(
  "/documents/:docId",
  handle(async (req, res) => {
    const { doc } = await requireAction(req.user!.userId, req.params.docId, "delete");
    await deleteDocument(doc.docId);
    await deleteAllSharesForDoc(doc.docId);
    await deleteAllUpdatesForDoc(doc.docId);
    res.status(204).end();
  }),
);
