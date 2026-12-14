import type { Role, ShareRole } from "./access";
import type { UserPublic } from "./users";

export type TipTapJSON = { type: "doc"; content?: unknown[]; [k: string]: unknown };

export interface DocumentSummary {
  docId: string;
  title: string;
  owner: UserPublic;
  myRole: Role;
  updatedAt: string;
}

export interface DocumentDetail extends DocumentSummary {
  content: TipTapJSON;
  version: number;
}

export interface ShareEntry {
  user: UserPublic;
  role: ShareRole;
}

export type ErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "CONFLICT"
  | "CONTENT_TOO_LARGE"
  | "INTERNAL";

export interface ApiError {
  error: { code: ErrorCode; message: string };
}

/** WebSocket messages (spec/03 M6 - Live editing (WebSocket)). */
export type LiveMessage =
  | { type: "update"; data: string }
  | { type: "awareness"; data: string }
  | { type: "hello" }
  | { type: "error"; code: "FORBIDDEN" };
