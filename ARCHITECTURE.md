# Architecture note — Ajaia Docs

## What I built, in one picture

```
 Browser: React + TipTap (Amplify Hosting)
    │  HTTPS JSON, Bearer JWT                 │  WSS: Yjs updates + presence
    ▼                                          ▼
 API Gateway HTTP API                    API Gateway WebSocket API
    ▼                                          ▼  $connect / $disconnect / $default
 Lambda: Express app                     3 Lambdas (same handler code as local ws server)
        \                                     /        └─► Management API (push to other tabs)
         ▼                                   ▼
   DynamoDB: Documents · Shares · DocUpdates · Connections
```

Locally, the same code runs as one Node process: dynalite (an in-memory DynamoDB), Express on :3001, a `ws` server on :3002 and Vite. Nothing else is needed.

## What I prioritized, and why

1. **Access rules that are actually enforced.** Sharing is the part reviewers can break most easily. One function, `can(role, action)` in `shared/src/access.ts`, decides everything, and both the HTTP routes and the WebSocket handlers call it. If a user has no role on a document, they get **404**, so we never reveal that the document exists. If they have a role but not the right one, they get **403**. The main test (`api/test/access.test.ts`) checks the full owner / editor / viewer / stranger matrix.
2. **No silent data loss.** Every HTTP save carries a version number and is a conditional write. A stale tab gets a 409 and a "Reload" banner instead of overwriting someone's work. Live edits are stored as **append-only rows**, so two Lambdas saving at the same moment can't erase each other. A compaction step merges the rows into one: it writes the merged row first, then deletes only the rows it read.
3. **Safe content by construction.** The server never stores HTML. It stores TipTap JSON, checked against the editor's own schema. A `<script>`, an image or an `onerror` attribute simply can't be represented. Links must be http, https or mailto. For imports, the browser converts the file (marked, mammoth), DOMPurify cleans it, and it becomes JSON. The server then checks it again. Converting in the browser also avoids Lambda's 6 MB request limit (files grow about a third when they are base64-encoded on the way in).
4. **Live co-editing as the stretch, built on the core.** I used Yjs, a library that merges edits from many people without losing any. It runs over our own small WebSocket protocol (`update` / `awareness` / `hello`). The first load comes over HTTP, because WebSocket messages are capped at 128 KB. Viewers join live and see changes, but their edits are dropped both on the server and in the client. Removing someone's access closes their open socket right away. If `VITE_WS_URL` is unset, the editor falls back to HTTP autosave with the 409 check.

## Data model (DynamoDB)

| Table | Key | Index | Holds |
|---|---|---|---|
| Documents | docId | byOwner (ownerId, updatedAt) | title, ownerId, content (TipTap JSON string), version |
| Shares | docId + userId | byUser (userId, docId) | role: editor/viewer (the owner has no share row) |
| DocUpdates | docId + updateId | – | Yjs update bytes (append-only; compacted) |
| Connections | connectionId | byDoc | open sockets, with role at connect time; TTL 2 h |

Users are a fixed list in code (`SEEDED_USERS`). Signing in means picking one and receiving a 12-hour HS256 token.

## Deliberate cuts

- **Real authentication** (passwords, OAuth). Seeded users let reviewers test sharing in seconds, and the server still checks a signed token on every call.
- **Attachments / keeping the original file.** Import turns a file into a document. No S3.
- **Images, tables, comments, version history, export, share links.** None of these are in scope.
- **Editors re-sharing, renaming or deleting.** Only the owner can.
- **Phone layout.** The app is laptop-first and works on a tablet.

## Built for Lambda's limits

Every WebSocket message is one Lambda call, and this AWS account allows only 10 Lambdas running at once. So the client batches edits every 200 ms and sends presence at most every 300 ms. Two seconds after typing stops, it re-sends its full Yjs state. Yjs ignores updates the server already has, so any message dropped by throttling is repaired. This came from a real failure on the deployed site, and the live browser test now covers it.

## Risks I know about

- The token is in the WebSocket URL, so it can appear in access logs. That's acceptable for demo users. A real product would use a short-lived connect ticket.
- dynalite (the local DynamoDB stand-in) is not actively maintained. It is only used for local development and tests.
- Compaction is skipped for documents whose merged Yjs state is over about 350 KB. Those documents keep working, but won't compact.

## Where the decisions are written down

The full trail is in `requirements/` (what to build), `spec/` (how: data model, API, build plan, agent playbook) and `design/` + `spec/08-ui-design.md` (how it looks, with a picture of every screen).
