import { Router } from "express";
import { requireUser } from "../auth";
import { handle } from "../errors";
import { requireAction } from "../services/access";
import { loadMergedState } from "../services/yjs";

export const liveRouter = Router();
liveRouter.use(requireUser);

/** First load of a live document goes over HTTP (WebSocket messages max out at 128 KB). */
liveRouter.get(
  "/documents/:docId/live-state",
  handle(async (req, res) => {
    const { doc, role } = await requireAction(req.user!.userId, req.params.docId, "liveJoin");
    const state = await loadMergedState(doc);
    res.json({ state: Buffer.from(state).toString("base64"), role });
  }),
);
