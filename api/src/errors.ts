import type { NextFunction, Request, RequestHandler, Response } from "express";
import { ZodError } from "zod";
import type { ErrorCode } from "@ajaia/shared";

export class HttpError extends Error {
  constructor(public status: number, public code: ErrorCode, message: string) {
    super(message);
  }
}

export const notFound = () => new HttpError(404, "NOT_FOUND", "Document not found or you don't have access.");
export const forbidden = (msg = "You don't have permission to do that.") => new HttpError(403, "FORBIDDEN", msg);
export const badRequest = (msg: string) => new HttpError(400, "VALIDATION_ERROR", msg);

/** Express 4 does not catch rejected promises; this forwards them to the error handler. */
export const handle =
  (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res).catch(next);
  };

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    const where = issue?.path.length ? `${issue.path.join(".")}: ` : "";
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: `${where}${issue?.message ?? "Invalid request."}` } });
    return;
  }
  const e = err as { type?: string };
  if (e?.type === "entity.parse.failed") {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "The request body is not valid JSON." } });
    return;
  }
  if (e?.type === "entity.too.large") {
    res.status(413).json({ error: { code: "CONTENT_TOO_LARGE", message: "This request is too large." } });
    return;
  }
  console.error("Unhandled error", err);
  res.status(500).json({ error: { code: "INTERNAL", message: "Something went wrong. Please try again." } });
}
