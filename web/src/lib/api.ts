import type { ApiError, DocumentDetail, DocumentSummary, ShareEntry, TipTapJSON, UserPublic } from "@ajaia/shared";
import { clearSession, getSession } from "./session";

export const API_URL: string = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:3001" : "");
/** Empty string turns live editing off (the editor then uses HTTP autosave + version check). */
export const WS_URL: string = import.meta.env.VITE_WS_URL ?? (import.meta.env.DEV ? "ws://localhost:3002" : "");

export class ApiRequestError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const session = getSession();
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiRequestError(0, "NETWORK", "Can't reach the server. Try again.");
  }
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => null)) as T | ApiError | null;
  if (!res.ok) {
    const err = (data as ApiError | null)?.error;
    if (res.status === 401 && path !== "/session") {
      clearSession();
      window.location.assign("/login?expired=1");
    }
    throw new ApiRequestError(res.status, err?.code ?? "INTERNAL", err?.message ?? "Something went wrong. Please try again.");
  }
  return data as T;
}

export const api = {
  signIn: (userId: string) => request<{ token: string; user: UserPublic }>("POST", "/session", { userId }),
  users: () => request<{ users: UserPublic[] }>("GET", "/users"),
  list: (scope: "owned" | "shared", q?: string) =>
    request<{ documents: DocumentSummary[] }>("GET", `/documents?scope=${scope}${q ? `&q=${encodeURIComponent(q)}` : ""}`),
  create: () => request<DocumentDetail>("POST", "/documents", {}),
  importDoc: (title: string, content: TipTapJSON, sourceType: string) =>
    request<DocumentDetail>("POST", "/documents/import", { title, content, sourceType }),
  get: (docId: string) => request<DocumentDetail>("GET", `/documents/${docId}`),
  rename: (docId: string, title: string) => request<{ title: string; version: number }>("PATCH", `/documents/${docId}`, { title }),
  save: (docId: string, content: TipTapJSON, baseVersion: number) =>
    request<{ version: number; updatedAt: string }>("PATCH", `/documents/${docId}`, { content, baseVersion }),
  remove: (docId: string) => request<void>("DELETE", `/documents/${docId}`),
  shares: (docId: string) => request<{ owner: UserPublic; shares: ShareEntry[] }>("GET", `/documents/${docId}/shares`),
  share: (docId: string, email: string, role: "editor" | "viewer") =>
    request<{ shares: ShareEntry[] }>("PUT", `/documents/${docId}/shares`, { email, role }),
  unshare: (docId: string, userId: string) => request<{ shares: ShareEntry[] }>("DELETE", `/documents/${docId}/shares/${userId}`),
  liveState: (docId: string) => request<{ state: string; role: string }>("GET", `/documents/${docId}/live-state`),
};
