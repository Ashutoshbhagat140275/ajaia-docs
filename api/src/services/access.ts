import { can, type Action, type Role } from "@ajaia/shared";
import { getDocument, type DocumentRow } from "../repos/documents";
import { getShare } from "../repos/shares";
import { forbidden, notFound } from "../errors";

export async function getRole(userId: string, doc: Pick<DocumentRow, "docId" | "ownerId"> | undefined): Promise<Role | null> {
  if (!doc) return null;
  if (doc.ownerId === userId) return "owner";
  const share = await getShare(doc.docId, userId);
  return share?.role ?? null;
}

/**
 * Loads the document and checks the action. No role (or no document) is 404, so we never reveal a
 * document exists; a role without the right is 403.
 */
export async function requireAction(userId: string, docId: string, action: Action): Promise<{ doc: DocumentRow; role: Role }> {
  const doc = await getDocument(docId);
  const role = await getRole(userId, doc);
  if (!doc || !role) throw notFound();
  if (!can(role, action)) throw forbidden();
  return { doc, role };
}
