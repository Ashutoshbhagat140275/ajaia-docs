import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import { findUserById, type UserPublic } from "@ajaia/shared";
import { HttpError } from "./errors";

declare module "express-serve-static-core" {
  interface Request {
    user?: UserPublic;
  }
}

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (s) return s;
  if (process.env.AWS_LAMBDA_FUNCTION_NAME) throw new Error("JWT_SECRET is not set");
  return "local-dev-secret-not-for-production";
}

export function signToken(userId: string): string {
  return jwt.sign({}, secret(), { subject: userId, expiresIn: "12h", algorithm: "HS256" });
}

/** Returns the seeded user a token belongs to, or undefined for a missing/invalid/expired token. */
export function verifyToken(token: string | undefined): UserPublic | undefined {
  if (!token) return undefined;
  try {
    const payload = jwt.verify(token, secret(), { algorithms: ["HS256"] });
    return typeof payload === "object" && payload.sub ? findUserById(payload.sub) : undefined;
  } catch {
    return undefined;
  }
}

export function requireUser(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : undefined;
  const user = verifyToken(token);
  if (!user) return next(new HttpError(401, "UNAUTHENTICATED", "Please pick a user again."));
  req.user = user;
  next();
}
