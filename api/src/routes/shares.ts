import { Router } from "express";
import { findUserByEmail, findUserById, shareBody, type ShareEntry } from "@ajaia/shared";
import { requireUser } from "../auth";
import { badRequest, handle } from "../errors";
import { deleteShare, listSharesForDoc, upsertShare } from "../repos/shares";
import { requireAction } from "../services/access";
import { closeUserConnections } from "../ws/handlers";

export const sharesRouter = Router();
sharesRouter.use(requireUser);

async function entries(docId: string): Promise<ShareEntry[]> {
  const rows = await listSharesForDoc(docId);
  return rows
    .map((r) => ({ user: findUserById(r.userId)!, role: r.role }))
    .filter((e) => e.user)
    .sort((a, b) => a.user.name.localeCompare(b.user.name));
}

sharesRouter.get(
  "/documents/:docId/shares",
  handle(async (req, res) => {
    const { doc } = await requireAction(req.user!.userId, req.params.docId, "share");
    res.json({ owner: findUserById(doc.ownerId), shares: await entries(doc.docId) });
  }),
);

sharesRouter.put(
  "/documents/:docId/shares",
  handle(async (req, res) => {
    const me = req.user!.userId;
    const { doc } = await requireAction(me, req.params.docId, "share");
    const { email, role } = shareBody.parse(req.body);
    const target = findUserByEmail(email);
    if (!target) throw badRequest("No user with that email. Try alice@, bob@ or carol@ajaia.test.");
    if (target.userId === doc.ownerId) throw badRequest("You already own this document.");
    await upsertShare({ docId: doc.docId, userId: target.userId, role, grantedBy: me }, new Date().toISOString());
    res.json({ shares: await entries(doc.docId) });
  }),
);

sharesRouter.delete(
  "/documents/:docId/shares/:userId",
  handle(async (req, res) => {
    const { doc } = await requireAction(req.user!.userId, req.params.docId, "share");
    await deleteShare(doc.docId, req.params.userId);
    await closeUserConnections(doc.docId, req.params.userId).catch((e) => console.warn("closeUserConnections failed", e));
    res.json({ shares: await entries(doc.docId) });
  }),
);
