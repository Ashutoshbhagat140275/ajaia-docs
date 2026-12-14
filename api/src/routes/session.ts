import { Router } from "express";
import { findUserById, SEEDED_USERS, sessionBody } from "@ajaia/shared";
import { requireUser, signToken } from "../auth";
import { badRequest, handle } from "../errors";

export const sessionRouter = Router();

sessionRouter.post(
  "/session",
  handle(async (req, res) => {
    const { userId } = sessionBody.parse(req.body);
    const user = findUserById(userId);
    if (!user) throw badRequest("Unknown user.");
    res.json({ token: signToken(user.userId), user });
  }),
);

sessionRouter.get("/users", requireUser, (_req, res) => {
  res.json({ users: SEEDED_USERS });
});
