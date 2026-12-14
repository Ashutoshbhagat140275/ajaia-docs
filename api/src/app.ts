import express from "express";
import cors from "cors";
import { errorHandler, HttpError } from "./errors";
import { sessionRouter } from "./routes/session";
import { documentsRouter } from "./routes/documents";
import { sharesRouter } from "./routes/shares";
import { liveRouter } from "./routes/live";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  const origins = (process.env.ALLOWED_ORIGINS ?? "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  app.use(cors({ origin: origins, allowedHeaders: ["Content-Type", "Authorization"], methods: ["GET", "POST", "PATCH", "PUT", "DELETE"] }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.use("/api", sessionRouter);
  app.use("/api", sharesRouter);
  app.use("/api", liveRouter);
  app.use("/api", documentsRouter);
  app.use((_req, _res, next) => next(new HttpError(404, "NOT_FOUND", "Not found.")));
  app.use(errorHandler);
  return app;
}
