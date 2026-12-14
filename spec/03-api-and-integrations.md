# 03 - API and Integrations

## Conventions
- Base path `/api`. JSON in and out. Body limit 1 MB.
- Every route except `POST /api/session` needs `Authorization: Bearer <jwt>` → else **401** `UNAUTHENTICATED`.
- Bodies are checked with the zod schemas in `shared/src/schemas.ts` → else **400** `VALIDATION_ERROR` (message names the bad field).
- Error shape (always): `{ "error": { "code": "NOT_FOUND", "message": "Document not found or you don't have access." } }`
- Error codes: `UNAUTHENTICATED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `VALIDATION_ERROR` 400, `CONFLICT` 409, `CONTENT_TOO_LARGE` 413, `INTERNAL` 500 (no stack traces in the response; logged to CloudWatch).
- "No role" on a document is always **404** `NOT_FOUND`. "Has a role but not allowed" is **403** `FORBIDDEN`.
- Shapes used below (from `shared/src/types.ts`):
  - `UserPublic = { userId, name, email, color }`
  - `DocumentSummary = { docId, title, owner: UserPublic, myRole: Role, updatedAt }`
  - `DocumentDetail = DocumentSummary & { content: TipTapJSON, version: number }`
  - `ShareEntry = { user: UserPublic, role: "viewer" | "editor" }`

## M1 - Session

### POST /api/session
- **Who can call it:** anyone.
- **Input:** `{ userId: string }` (must be a `SEEDED_USERS` id).
- **Output:** `{ token: string, user: UserPublic }`.
- **Errors:** unknown userId → 400 `VALIDATION_ERROR` "Unknown user."

### GET /api/users
- **Who can call it:** signed in.
- **Output:** `{ users: UserPublic[] }` (all seeded users; used by the user switcher and share dialog).

### GET /api/health
- **Who can call it:** anyone. **Output:** `{ ok: true }`. Used to check a deploy.

## M2 - Documents

### POST /api/documents
- **Who can call it:** signed in (becomes owner).
- **Input:** `{ title?: string }` (trimmed, 1–200; default "Untitled document").
- **Output:** 201 `DocumentDetail` (empty doc content `{type:"doc",content:[{type:"paragraph"}]}`, version 1, source `blank`).

### GET /api/documents/:docId
- **Who can call it:** `read`.
- **Output:** `DocumentDetail`.
- **Errors:** no role / missing → 404.

### PATCH /api/documents/:docId
- **Who can call it:** `rename` for `title`; `edit` for `content`.
- **Input:** `{ title?: string, content?: TipTapJSON, baseVersion?: number }`. At least one of title/content. `baseVersion` is **required** with `content`.
- **Output:** `{ version: number, updatedAt: string, title: string }`.
- **Rules:**
  - Content goes through `validateContent` (schema check + link check + size).
  - Content save is a conditional write: only if stored `version === baseVersion`; then `version + 1`.
  - Rename does not change `version`.
- **Errors:** editor sends title → 403; viewer sends content → 403; version mismatch → 409 `CONFLICT` "This document was changed somewhere else. Reload to get the latest version."; too big → 413; invalid content → 400.

### DELETE /api/documents/:docId
- **Who can call it:** `delete` (owner).
- **Output:** 204. Also deletes the doc's Shares and DocUpdates rows.
- **Errors:** editor/viewer → 403; no role → 404.

## M3 - Documents list

### GET /api/documents?scope=owned|shared&q=
- **Who can call it:** signed in.
- **Input:** `scope` (required, `owned` or `shared`), `q` (optional title search, case-insensitive "contains", max 100 chars).
- **Output:** `{ documents: DocumentSummary[] }` sorted by `updatedAt` newest first.
- **How:** `owned` → query GSI `byOwner` (descending). `shared` → query Shares GSI `byUser` → BatchGet Documents → sort in code. `q` filters in code (fine at this size).
- **Errors:** bad scope → 400.

## M4 - Import

### POST /api/documents/import
- **Who can call it:** signed in (becomes owner).
- **Input:** `{ title: string, content: TipTapJSON, sourceType: "txt" | "md" | "docx" | "html" }`. The browser has already converted the file (see 04 M4 - File import).
- **Output:** 201 `DocumentDetail` (source `import`).
- **Rules:** same `validateContent` as PATCH. Title = file name without the extension, trimmed to 200 chars, "Imported document" if empty.
- **Errors:** invalid content (e.g. a node type that is not in the schema) → 400 "This file contains content we can't import."; too big → 413 "This file is too large to import (max ~350 KB of text after conversion)."

**Why the server receives JSON, not HTML:** the server never stores HTML. It checks the JSON against the editor schema, so script tags and event handlers simply can't exist in a stored document. This is the server-side "cleaning" the requirements ask for.

## M5 - Sharing

### GET /api/documents/:docId/shares
- **Who can call it:** `share` (owner).
- **Output:** `{ owner: UserPublic, shares: ShareEntry[] }`.

### PUT /api/documents/:docId/shares
- **Who can call it:** `share` (owner).
- **Input:** `{ email: string, role: "viewer" | "editor" }` (email lower-cased + trimmed).
- **Output:** `{ shares: ShareEntry[] }` (full new list).
- **Rules:** email must match a seeded user; can't be the owner; existing share → role is updated (no duplicate).
- **Errors:** unknown email → 400 "No user with that email. Try alice@, bob@ or carol@ajaia.test."; owner's own email → 400 "You already own this document."; non-owner → 403.

### DELETE /api/documents/:docId/shares/:userId
- **Who can call it:** `share` (owner).
- **Output:** `{ shares: ShareEntry[] }`.
- **Rules:** missing share → still 200 (nothing to do). Also closes that user's open live connections for this doc (best effort, M6).

## M6 - Live editing (HTTP)

### GET /api/documents/:docId/live-state
- **Who can call it:** `liveJoin`.
- **Output:** `{ state: string /* base64 Yjs update */, role: Role }`.
- **Rules:** if `liveSeeded` is not true → build a Yjs doc from `content` (`services/yjs.ts seedFromJson`, using `getSchema(editorExtensions)` + `y-prosemirror`), append it as a `seed` row, set `liveSeeded = true` with a conditional write (if two requests race, the loser doesn't add a second seed; it re-reads). Then return `Y.mergeUpdates` of all rows.
- **Errors:** no role → 404.

## M6 - Live editing (WebSocket)

Address: `VITE_WS_URL?docId=<id>&token=<jwt>`. Messages are JSON text frames.

### $connect → onConnect
- Checks token (else refuse: return 401) and `can(role, "liveJoin")` (else 403). Saves a `Connections` row with role and TTL.

### $default → onMessage
| Message from browser | Who | What the server does |
|---|---|---|
| `{ "type": "update", "data": "<base64>" }` | `liveEdit` only (viewer → dropped, logged) | Append `DocUpdates` row; set `Documents.updatedAt`; push same message to the doc's other connections; if row count ≥ 100 → compact. |
| `{ "type": "awareness", "data": "<base64>" }` | anyone connected | Push to the doc's other connections. Not stored. |
| `{ "type": "hello" }` | anyone connected | Push `{ "type": "hello" }` to others, so they resend their awareness (presence) at once. |
| anything else / > 120 KB | – | Dropped, logged. |

Server → browser messages: the same `update` / `awareness` / `hello` shapes, plus `{ "type": "error", "code": "FORBIDDEN" }` before closing a connection whose access was removed.

### $disconnect → onDisconnect
- Delete the `Connections` row. If the doc has no other connections → compact.

### Compaction (`repos/docUpdates.ts compact(docId)`)
1. Query all rows; if fewer than 2 → stop.
2. `merged = Y.mergeUpdates(rows)`; write one new row `kind: "compacted"`.
3. Write `Documents.content = toJsonSnapshot(merged)`, `updatedAt`, and `version = version + 1` (so an old non-live tab gets a 409 instead of overwriting live edits).
4. Delete exactly the rows read in step 1 (BatchWrite, 25 at a time).
- If merged state > 350 KB → skip compaction and log (the doc keeps working).

## Outside services

### AWS API Gateway Management API (provider: AWS)
- **What we send:** `PostToConnection(connectionId, message)` to push messages; `DeleteConnection` to close a removed user's socket.
- **What comes back:** 200, or **410 Gone** if the browser already left.
- **Webhooks:** none.
- **Limits:** 128 KB per message; free tier 1M messages + 750k connection-minutes / month (enough).
- **When it fails:** 410 → delete that `Connections` row, carry on. Other errors → log, carry on (the browser re-syncs on reconnect by loading live-state again).
- **Locally:** `LocalBroadcaster` sends over the `ws` server instead (same `Broadcaster` interface: `send(connectionId, msg)`, `close(connectionId)`).

### Amazon DynamoDB (provider: AWS; dynalite locally)
- **What we send:** Get/Put/Update/Query/BatchGet/BatchWrite via `@aws-sdk/lib-dynamodb`.
- **Limits:** 400 KB per row; on-demand billing, free tier covers this demo.
- **When it fails:** conditional-check failure → 409 (content save) or re-read (live seed). Throttling → SDK retries by default; then 500 `INTERNAL` "Something went wrong. Please try again."
